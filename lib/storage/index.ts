import { LocalStorageScheduleRepository, STORAGE_KEY, isValidAppState, parseAppState } from './local-storage-repository'
import type { ScheduleRepository } from './types'

export type { ScheduleRepository }
export { LocalStorageScheduleRepository, STORAGE_KEY, isValidAppState, parseAppState }

// MVP v0.3 구현체: DB 없이 localStorage 사용 (Post-MVP에서 SupabaseScheduleRepository 등으로 교체)
export const scheduleRepository: ScheduleRepository = new LocalStorageScheduleRepository()
