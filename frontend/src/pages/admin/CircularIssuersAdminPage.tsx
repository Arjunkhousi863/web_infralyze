import { queryKeys, useAdminCircularIssuers } from '@/hooks/queries';
import { CircularLookupAdmin } from '@/pages/admin/circular-lookup-admin';
import { circularIssuersService } from '@/services/circular-lookups.service';

export function CircularIssuersAdminPage() {
  const query = useAdminCircularIssuers();
  return (
    <CircularLookupAdmin
      title="Circular issuers"
      noun="issuer"
      recordLabel="Circular issuer"
      queryKey={queryKeys.adminCircularIssuers}
      query={query}
      saveItem={(id, input) =>
        id ? circularIssuersService.update(id, input) : circularIssuersService.create(input)
      }
      deleteItem={(id) => circularIssuersService.remove(id)}
    />
  );
}
