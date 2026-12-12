import { Navigate, useParams } from 'react-router-dom';

export function CircularDetailPage() {
  const { id = '' } = useParams();
  return <Navigate to={`/circulars?id=${encodeURIComponent(id)}`} replace />;
}
