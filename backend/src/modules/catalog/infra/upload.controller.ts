import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { BadRequestException, Controller, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { StoreAdminGuard } from '../../../shared/auth/store-admin.guard.js';

export const UPLOADS_DIR = 'uploads';

@Controller('uploads')
export class UploadController {
  @UseGuards(StoreAdminGuard)
  @Post()
  async upload(@Req() request: Request) {
    const file: unknown = request.body;
    if (!Buffer.isBuffer(file) || file.readUInt16BE(0) !== 0xffd8) {
      throw new BadRequestException('Send a JPEG image');
    }
    const name = `${randomUUID()}.jpg`;
    await writeFile(`${UPLOADS_DIR}/${name}`, file);
    return { url: `${request.protocol}://${request.get('host')}/uploads/${name}` };
  }
}
