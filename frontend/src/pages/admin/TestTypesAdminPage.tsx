import { CircularLookupAdmin } from '@/pages/admin/circular-lookup-admin';
import { queryKeys, useAdminTestTypes } from '@/hooks/queries';
import { testTypesService } from '@/services/test-lookups.service';

export function TestTypesAdminPage() {
  const query = useAdminTestTypes();
  return (
    <CircularLookupAdmin
      title="Test types"
      noun="test type"
      plural="test types"
      recordLabel="Test type"
      queryKey={queryKeys.adminTestTypes}
      query={query}
      description="# is the order shown in the test type dropdown — drag a row by its handle to reorder."
      deleteHint="This fails if tests still reference it."
      saveItem={(id, input) =>
        id ? testTypesService.update(id, input) : testTypesService.create(input)
      }
      deleteItem={(id) => testTypesService.remove(id)}
    />
  );
}
