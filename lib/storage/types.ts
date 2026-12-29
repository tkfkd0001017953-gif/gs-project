import type { AppState } from '@/lib/schedule'

export interface ScheduleRepository {
  load(): Promise<AppState>
  save(state: AppState): Promise<void>
  clear(): Promise<void>
}
