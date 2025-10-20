import { Module } from '@nestjs/common';
import { PointHistoryTable } from './point-history.table';
import { UserPointTable } from './user-point.table';

@Module({
  providers: [UserPointTable, PointHistoryTable],
  exports: [UserPointTable, PointHistoryTable],
})
export class DatabaseModule {}
