import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Job, JobStatus } from './entities/job.entity';
import { CreateJobDto } from './dto/create-job.dto';
import { UpdateJobDto } from './dto/update-job.dto';
import { SearchJobsDto } from './dto/search-jobs.dto';
import { User, Role } from '../users/entities/user.entity';

@Injectable()
export class JobsService {
  constructor(
    @InjectRepository(Job)
    private readonly jobsRepo: Repository<Job>,
  ) {}

  create(dto: CreateJobDto, employer: User): Promise<Job> {
    const job = this.jobsRepo.create({
      ...dto,
      tags: dto.tags ?? [],
      employerId: employer.id,
      status: JobStatus.DRAFT,
    });
    return this.jobsRepo.save(job);
  }

  async findAll(search: SearchJobsDto): Promise<Job[]> {
    const qb = this.jobsRepo
      .createQueryBuilder('job')
      .leftJoinAndSelect('job.employer', 'employer')
      .where('job.status = :status', { status: JobStatus.PUBLISHED });

    if (search.q) {
      qb.andWhere('(job.title LIKE :q OR job.description LIKE :q)', {
        q: `%${search.q}%`,
      });
    }

    if (search.location) {
      qb.andWhere('job.location LIKE :location', { location: `%${search.location}%` });
    }

    if (search.tag) {
      qb.andWhere('job.tags LIKE :tag', { tag: `%${search.tag}%` });
    }

    return qb.orderBy('job.createdAt', 'DESC').getMany();
  }

  async findAllForEmployer(employerId: number): Promise<Job[]> {
    return this.jobsRepo.find({
      where: { employerId },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Job> {
    const job = await this.jobsRepo.findOne({ where: { id } });
    if (!job) throw new NotFoundException(`Job #${id} not found`);
    return job;
  }

  async update(id: number, dto: UpdateJobDto, user: User): Promise<Job> {
    const job = await this.findOne(id);
    this.assertOwnerOrAdmin(job, user);
    Object.assign(job, dto);
    if (dto.tags !== undefined) job.tags = dto.tags;
    return this.jobsRepo.save(job);
  }

  async publish(id: number, user: User): Promise<Job> {
    const job = await this.findOne(id);
    this.assertOwnerOrAdmin(job, user);
    job.status = JobStatus.PUBLISHED;
    return this.jobsRepo.save(job);
  }

  async unpublish(id: number, user: User): Promise<Job> {
    const job = await this.findOne(id);
    this.assertOwnerOrAdmin(job, user);
    job.status = JobStatus.DRAFT;
    return this.jobsRepo.save(job);
  }

  async remove(id: number, user: User): Promise<void> {
    const job = await this.findOne(id);
    this.assertOwnerOrAdmin(job, user);
    await this.jobsRepo.remove(job);
  }

  private assertOwnerOrAdmin(job: Job, user: User): void {
    if (user.role !== Role.ADMIN && job.employerId !== user.id) {
      throw new ForbiddenException('You do not own this job');
    }
  }
}
