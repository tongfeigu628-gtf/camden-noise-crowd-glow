import { queryOptions } from '@tanstack/react-query';
import { readLiveData } from './live.functions';
export const liveQuery = queryOptions({ queryKey: ['live-reports'], queryFn: () => readLiveData(), staleTime: 10000, refetchInterval: 30000 });
