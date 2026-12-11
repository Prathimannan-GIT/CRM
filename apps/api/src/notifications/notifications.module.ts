import { Module } from '@nestjs/common';
import { NotificationsAndSearchController } from './notifications-search.controller';

@Module({
  controllers: [NotificationsAndSearchController],
})
export class NotificationsModule {}

