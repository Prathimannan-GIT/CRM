'use client';

import { useEffect } from 'react';
import { io } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SOCKET_EVENTS } from '@zara/shared-types';
import { useAuthStore } from '@/store/auth.store';

export function useRealtimeSync() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!accessToken || !activeOrgId) return;
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'http://127.0.0.1:4000';
    const socket = io(wsUrl, {
      auth: { token: accessToken, organizationId: activeOrgId },
      transports: ['websocket', 'polling'],
      reconnection: true,
    });

    const onEvent = (label: string, invalidateKeys: string[][]) => () => {
      toast.info(label);
      for (const key of invalidateKeys) {
        queryClient.invalidateQueries({ queryKey: key });
      }
    };

    socket.on(SOCKET_EVENTS.LEAD_CREATED, onEvent('New lead captured', [['leads'], ['dashboard']]));
    socket.on(SOCKET_EVENTS.LEAD_ASSIGNED, onEvent('Lead assigned', [['leads']]));
    socket.on(SOCKET_EVENTS.CUSTOMER_UPDATED, onEvent('Customer profile updated', [['customers']]));
    socket.on(SOCKET_EVENTS.DEAL_STAGE_CHANGED, onEvent('Pipeline deal updated', [['opportunities'], ['dashboard']]));
    socket.on(SOCKET_EVENTS.TASK_ASSIGNED, onEvent('Task assigned', [['tasks'], ['dashboard']]));
    socket.on(SOCKET_EVENTS.TASK_COMPLETED, onEvent('Task completed', [['tasks'], ['dashboard']]));
    socket.on(SOCKET_EVENTS.TICKET_CREATED, onEvent('New support ticket', [['tickets']]));
    socket.on(SOCKET_EVENTS.TICKET_ESCALATED, onEvent('Support ticket escalated', [['tickets']]));
    socket.on(SOCKET_EVENTS.INVOICE_PAID, onEvent('Invoice payment recorded', [['invoices'], ['dashboard']]));
    socket.on(SOCKET_EVENTS.COMMITMENT_OVERDUE, onEvent('Commitment alert triggered', [['commitments']]));
    socket.on(SOCKET_EVENTS.WORKFLOW_COMPLETED, onEvent('Workflow execution completed', [['workflows']]));
    socket.on(SOCKET_EVENTS.NOTIFICATION_CREATED, () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    });

    return () => {
      socket.disconnect();
    };
  }, [accessToken, activeOrgId, queryClient]);
}

