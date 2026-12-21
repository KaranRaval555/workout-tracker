import { IsInt, IsNumber, Min } from 'class-validator';

export class CreateSetDto {
  @IsInt()
  exercise_id: number;

  @IsInt()
  @Min(1)
  set_number: number;

  @IsNumber()
  weight: number;

  @IsInt()
  @Min(1)
  reps: number;
}

export class UpdateSetDto {
  @IsNumber()
  weight: number;

  @IsInt()
  @Min(1)
  reps: number;
}
