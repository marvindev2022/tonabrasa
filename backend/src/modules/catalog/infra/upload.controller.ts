import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { BadRequestException, Controller, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import express, { type Request, type Response } from 'express';
import { StoreAdminGuard } from '../../../shared/auth/store-admin.guard.js';
import { Env } from '../../../config/env.js';

export const UPLOADS_DIR = 'uploads';
const parseImage = express.raw({ type: 'image/jpeg', limit: '2mb', inflate: false });

const readImage = (request: Request, response: Response): Promise<unknown> =>
  new Promise((resolve, reject) => {
    parseImage(request, response, (error?: unknown) => (error ? reject(error) : resolve(request.body)));
  });

@Controller('uploads')
export class UploadController {
  constructor(private readonly config: ConfigService<Env, true>) {}

  @UseGuards(StoreAdminGuard)
  @Post()
  async upload(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const file = await readImage(request, response);
    if (!Buffer.isBuffer(file) || file.length < 4 || file.readUInt16BE(0) !== 0xffd8) {
      throw new BadRequestException('Send a JPEG image');
    }
    const name = `${randomUUID()}.jpg`;
    await writeFile(`${UPLOADS_DIR}/${name}`, file);
    const origin = this.config.get('PUBLIC_URL', { infer: true }) ?? `${request.protocol}://${request.get('host')}`;
    return { url: `${origin}/uploads/${name}` };
  }
}
