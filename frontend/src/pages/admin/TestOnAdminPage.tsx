import { CircularLookupAdmin } from '@/pages/admin/circular-lookup-admin';
import { queryKeys, useAdminTestOn } from '@/hooks/queries';
import { testOnService } from '@/services/test-lookups.service';

export function TestOnAdminPage() {
  const query = useAdminTestOn();
  return (
    <CircularLookupAdmin
      title="Test on"
      noun="option"
      plural="options"
      recordLabel="Test on option"
      queryKey={queryKeys.adminTestOn}
      query={query}
      description="# is the order shown in the test-on dropdown — drag a row by its handle to reorder."
      deleteHint="This fails if tests still reference it."
      saveItem={(id, input) => (id ? testOnService.update(id, input) : testOnService.create(input))}
      deleteItem={(id) => testOnService.remove(id)}
    />
  );
}
