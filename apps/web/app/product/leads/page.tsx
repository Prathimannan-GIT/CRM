import { ModuleShowcasePage } from '@/components/public/module-showcase';
import { PRODUCT_MODULE_SPECS } from '@/data/site-content';

export default function LeadsProductPage() {
  return <ModuleShowcasePage spec={PRODUCT_MODULE_SPECS.leads} />;
}

