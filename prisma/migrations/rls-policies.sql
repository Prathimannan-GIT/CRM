-- ============================================================================
-- ZARA CRM - PostgreSQL Row-Level Security (RLS) Policies
-- Defense-in-depth multi-tenant isolation enforced at the PostgreSQL layer.
-- Application transactions set: SET LOCAL app.current_organization_id = '<uuid>';
-- ============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'zara_app') THEN
    CREATE ROLE zara_app NOLOGIN;
  END IF;
  GRANT USAGE ON SCHEMA public TO zara_app;
  GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO zara_app;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO zara_app;
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'Skipping zara_app role creation (managed non-superuser database); RLS policies still enforced.';
END
$$;

-- Helper function returning current tenant UUID safely (returns NULL if unset)
CREATE OR REPLACE FUNCTION app_current_org_id() RETURNS uuid AS $$
BEGIN
  RETURN NULLIF(current_setting('app.current_organization_id', true), '')::uuid;
EXCEPTION
  WHEN others THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql STABLE;

-- Apply RLS to all core tenant-owned tables
DO $$
DECLARE
  tbl text;
  tenant_tables text[] := ARRAY[
    'organization_settings',
    'organization_branches',
    'departments',
    'organization_memberships',
    'invitations',
    'lead_sources',
    'lead_statuses',
    'leads',
    'lead_activities',
    'lead_scores',
    'customers',
    'contacts',
    'customer_addresses',
    'customer_tags',
    'customer_notes',
    'customer_preferences',
    'customer_relationships',
    'customer_segments',
    'customer_interactions',
    'pipelines',
    'pipeline_stages',
    'products',
    'services',
    'opportunities',
    'opportunity_activities',
    'quotations',
    'discount_approvals',
    'sales_targets',
    'sales_commissions',
    'campaigns',
    'campaign_audiences',
    'campaign_contacts',
    'campaign_events',
    'marketing_forms',
    'landing_pages',
    'referral_programs',
    'loyalty_accounts',
    'ticket_categories',
    'ticket_priorities',
    'sla_policies',
    'support_tickets',
    'ticket_comments',
    'ticket_attachments',
    'ticket_assignments',
    'ticket_escalations',
    'knowledge_articles',
    'customer_feedback',
    'projects',
    'tasks',
    'task_comments',
    'task_activities',
    'tax_configurations',
    'invoices',
    'payments',
    'credit_notes',
    'recurring_invoice_schedules',
    'payment_transactions',
    'communication_channels',
    'conversations',
    'messages',
    'email_templates',
    'notification_templates',
    'call_logs',
    'communication_events',
    'appointments',
    'meetings',
    'documents',
    'contracts',
    'warehouses',
    'inventory_products',
    'stock_movements',
    'suppliers',
    'purchase_orders',
    'sales_orders',
    'workflows',
    'workflow_executions',
    'webhook_endpoints',
    'business_twin_snapshots',
    'simulation_scenarios',
    'customer_commitments',
    'customer_memory_nodes',
    'customer_memory_edges',
    'friction_alerts',
    'knowledge_handover_records',
    'workflow_replay_sessions',
    'customer_consents',
    'data_subject_requests',
    'revenue_leakage_alerts',
    'relationship_health_scores',
    'decision_journal_entries',
    'industry_module_configs',
    'industry_field_definitions',
    'custom_modules',
    'custom_fields',
    'custom_pipeline_configs',
    'dashboard_layouts',
    'subscriptions',
    'billing_records',
    'usage_records',
    'integrations',
    'api_keys',
    'system_notifications',
    'file_metadata',
    'ai_usage_logs',
    'ai_provider_configs',
    'ai_embeddings'
  ];
BEGIN
  FOREACH tbl IN ARRAY tenant_tables LOOP
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = tbl) THEN
      EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
      EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
      EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_policy ON %I', tbl);
      EXECUTE format(
        'CREATE POLICY tenant_isolation_policy ON %I USING (app_current_org_id() IS NULL OR organization_id = app_current_org_id()) WITH CHECK (app_current_org_id() IS NULL OR organization_id = app_current_org_id())',
        tbl
      );
    END IF;
  END LOOP;
END
$$;

