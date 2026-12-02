import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';
import { CmsClient } from './cms.client.js';

@ApiTags('catalog')
@Controller()
export class CatalogController {
  constructor(private readonly cms: CmsClient) {}

  @Get('specialties')
  specialties() {
    return this.cms.specialties();
  }

  @Get('doctors')
  @ApiQuery({ name: 'specialty', required: false, description: 'Specialty slug' })
  @ApiQuery({ name: 'q', required: false, description: 'Search by doctor name, title or area' })
  async doctors(@Query('specialty') specialty?: string, @Query('q') q?: string) {
    const term = q?.trim().toLowerCase();
    return (await this.cms.doctors()).filter(
      (doctor) =>
        (!specialty || doctor.specialty?.slug === specialty) &&
        (!term ||
          [doctor.name, doctor.title, doctor.clinic?.area ?? ''].some((field) => field.toLowerCase().includes(term))),
    );
  }

  @Get('doctors/:id')
  async doctor(@Param('id') id: string) {
    const doctor = await this.cms.doctor(id);
    if (!doctor) throw new NotFoundException('Doctor not found');
    return doctor;
  }

  @Get('articles')
  articles() {
    return this.cms.articles();
  }

  @Get('articles/:slug')
  async article(@Param('slug') slug: string) {
    const article = await this.cms.article(slug);
    if (!article) throw new NotFoundException('Article not found');
    return article;
  }
}
