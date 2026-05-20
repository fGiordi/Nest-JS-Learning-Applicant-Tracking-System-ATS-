import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Application, ApplicationStatus } from '../applications/entities/application.entity';
import { Job, JobStatus } from '../jobs/entities/job.entity';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(Application)
    private readonly appRepo: Repository<Application>,
    @InjectRepository(Job)
    private readonly jobRepo: Repository<Job>,
  ) {}

  async jobStats(jobId: number) {
    const rows = await this.appRepo
      .createQueryBuilder('a')
      .select('a.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('a.jobId = :jobId', { jobId })
      .groupBy('a.status')
      .getRawMany<{ status: ApplicationStatus; count: string }>();

    const funnel: Record<string, number> = {
      [ApplicationStatus.APPLIED]: 0,
      [ApplicationStatus.REVIEWING]: 0,
      [ApplicationStatus.INTERVIEW]: 0,
      [ApplicationStatus.OFFER]: 0,
      [ApplicationStatus.REJECTED]: 0,
    };

    let total = 0;
    for (const row of rows) {
      funnel[row.status] = Number(row.count);
      total += Number(row.count);
    }

    return { jobId, total, funnel };
  }

  async employerOverview(employerId: number) {
    const jobs = await this.jobRepo.find({ where: { employerId } });

    const overview = await Promise.all(
      jobs.map(async (job) => {
        const count = await this.appRepo.count({ where: { jobId: job.id } });
        return {
          jobId: job.id,
          title: job.title,
          status: job.status,
          applicants: count,
        };
      }),
    );

    const published = overview.filter((j) => j.status === JobStatus.PUBLISHED);
    const totalApplicants = overview.reduce((sum, j) => sum + j.applicants, 0);

    return {
      totalJobs: jobs.length,
      publishedJobs: published.length,
      totalApplicants,
      jobs: overview,
    };
  }
}
