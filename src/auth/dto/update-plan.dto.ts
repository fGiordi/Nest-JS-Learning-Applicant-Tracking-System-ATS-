import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Plan } from '../../common/plans';

export class UpdatePlanDto {
  @ApiProperty({ enum: Plan, example: Plan.PRO, description: 'free | pro | enterprise' })
  @IsEnum(Plan)
  plan: Plan;
}
