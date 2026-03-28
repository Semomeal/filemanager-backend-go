import { ArgumentsHost, BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { validate } from 'class-validator';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { AllExceptionsFilter } from '../src/common/http/all-exceptions.filter';
import { AppModule } from '../src/app.module';
import { AppConfigService } from '../src/config/config.service';
import { NewFileDto } from '../src/files/dto/new-file.dto';
import { FilesService } from '../src/files/files.service';

describe('App integration tests', () => {
  let filesService: FilesService;
  let configService: AppConfigService;
  let tempRoot: string;

  beforeAll(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'filemanager-test-'));
    await fs.mkdir(path.join(tempRoot, 'files'), { recursive: true });
    await fs.writeFile(path.join(tempRoot, 'files', 'sample.txt'), 'hello');

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    filesService = moduleRef.get(FilesService);
    configService = moduleRef.get(AppConfigService);
    configService.setRoot(tempRoot);
  });

  afterAll(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it('lists files from the configured root', async () => {
    const response = await filesService.listRoot();

    expect(response).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: '/files',
          name: 'files',
          type: 'folder',
        }),
      ]),
    );
  });

  it('validates DTO fields for file creation', async () => {
    const dto = new NewFileDto();
    dto.name = 'broken';
    dto.type = 'invalid' as never;

    const errors = await validate(dto);

    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].constraints).toBeDefined();
  });

  it('resolves direct file metadata', async () => {
    const directFile = await filesService.getDirectFile('/files/sample.txt');

    expect(directFile.name).toBe('sample.txt');
    expect(directFile.absolutePath.endsWith(path.join('files', 'sample.txt'))).toBe(true);
  });

  it('formats http exceptions into { error } payloads', () => {
    const filter = new AllExceptionsFilter();
    const json = jest.fn();
    const status = jest.fn(() => ({ json }));
    const response = { status };

    const host = {
      switchToHttp: () => ({
        getResponse: () => response,
      }),
    } as ArgumentsHost;

    filter.catch(new BadRequestException('problem happened'), host);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({ error: 'problem happened' });
  });
});
