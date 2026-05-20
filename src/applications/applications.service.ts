import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Application } from './entities/application.entity';
import { ApplyDto } from './dto/apply.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { User, Role } from '../users/entities/user.entity';
import { JobsService } from '../jobs/jobs.service';
import { JobStatus } from '../jobs/entities/job.entity';

@Injectable()
export class ApplicationsService {
  constructor(
    @InjectRepository(Application)
    private readonly appRepo: Repository<Application>,
    private readonly jobsService: JobsService,
  ) {}

  async apply(dto: ApplyDto, candidate: User): Promise<Application> {
    const job = await this.jobsService.findOne(dto.jobId);

    if (job.status !== JobStatus.PUBLISHED) {
      throw new ForbiddenException('This job is not accepting applications');
    }

    const existing = await this.appRepo.findOne({
      where: { jobId: dto.jobId, candidateId: candidate.id },
    });
    if (existing) throw new ConflictException('You have already applied to this job');

    const application = this.appRepo.create({
      jobId: dto.jobId,
      candidateId: candidate.id,
      resumeUrl: dto.resumeUrl,
      coverLetter: dto.coverLetter,
    });
    return this.appRepo.save(application);
  }

  findByJob(jobId: number, requester: User): Promise<Application[]> {
    if (requester.role === Role.CANDIDATE) {
      throw new ForbiddenException('Candidates cannot view all applications for a job');
    }
    return this.appRepo.find({ where: { jobId }, order: { appliedAt: 'DESC' } });
  }

  findByCandidate(candidateId: number): Promise<Application[]> {
    return this.appRepo.find({ where: { candidateId }, order: { appliedAt: 'DESC' } });
  }

  async findOne(id: number): Promise<Application> {
    const app = await this.appRepo.findOne({ where: { id } });
    if (!app) throw new NotFoundException(`Application #${id} not found`);
    return app;
  }

  async updateStatus(id: number, dto: UpdateStatusDto, requester: User): Promise<Application> {
    if (requester.role === Role.CANDIDATE) {
      throw new ForbiddenException('Candidates cannot update application status');
    }
    const application = await this.findOne(id);
    application.status = dto.status;
    return this.appRepo.save(application);
  }

  async withdraw(id: number, candidate: User): Promise<void> {
    const application = await this.findOne(id);
    if (application.candidateId !== candidate.id) {
      throw new ForbiddenException('You can only withdraw your own applications');
    }
    await this.appRepo.remove(application);
  }
}
