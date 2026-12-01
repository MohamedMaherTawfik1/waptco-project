import { ActivityType } from '../entities/activity-log.entity';

export interface RecordActivityDto {
  type: ActivityType;
  adminId: string;
  adminName: string;
  itemId?: string;
  itemType?: string;
  itemName?: string;
  enquiryReference?: string;
  enquiryStatus?: 'New' | 'Reviewed' | 'Closed';
}
