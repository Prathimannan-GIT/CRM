import { Module } from '@nestjs/common';
import { BusinessTwinService } from './business-twin.service';
import { PromisesService } from './promises.service';
import { RadarAndLeakageService } from './radar-and-leakage.service';
import { ContinuityAndTrustService } from './continuity-and-trust.service';
import { IntelligenceController } from './intelligence.controller';

@Module({
  controllers: [IntelligenceController],
  providers: [
    BusinessTwinService,
    PromisesService,
    RadarAndLeakageService,
    ContinuityAndTrustService,
  ],
})
export class IntelligenceModule {}

