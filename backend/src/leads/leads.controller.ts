import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { LeadStatus } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { LeadsService } from './leads.service';

@Controller('leads')
export class LeadsController {
  constructor(private leadsService: LeadsService) {}

  @Post()
  create(@Body() dto: CreateLeadDto, @CurrentUser('id') userId: string) {
    return this.leadsService.create(dto, userId);
  }

  @Get()
  findAll(
    @Query('status') status?: LeadStatus,
    @Query('assignedToId') assignedToId?: string,
  ) {
    return this.leadsService.findAll(status, assignedToId);
  }

  @Get('pipeline')
  getPipelineSummary() {
    return this.leadsService.getPipelineSummary();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.leadsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateLeadDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.leadsService.update(id, dto, userId);
  }

  @Post(':id/convert')
  convert(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.leadsService.convert(id, userId);
  }

  @Post(':id/activities')
  addActivity(
    @Param('id') id: string,
    @Body('type') type: string,
    @Body('description') description: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.leadsService.addActivity(id, type, description, userId);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.leadsService.remove(id);
  }
}
