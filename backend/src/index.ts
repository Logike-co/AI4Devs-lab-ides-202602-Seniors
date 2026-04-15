import { Prisma, PrismaClient } from '@prisma/client';
import cors from 'cors';
import dotenv from 'dotenv';
import express, { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import {
  candidateWhereFromQuery,
  parseCandidateListQuery,
} from './candidateSearchParams';
import { validateCandidateBody } from './candidateValidation';

dotenv.config();

const prisma = new PrismaClient();
export const app = express();

const port = 3010;

const uploadRoot = path.join(__dirname, '../uploads/cvs');
fs.mkdirSync(uploadRoot, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadRoot),
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safe}`);
  },
});

const allowedMime = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (allowedMime.has(file.mimetype)) cb(null, true);
    else cb(new Error('Solo se permiten archivos PDF o DOCX.'));
  },
});

app.use(
  cors({
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true,
  }),
);
app.use(express.json());

app.get('/', (_req, res) => {
  res.send('Hola LTI!');
});

const candidateListSelect = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  education: true,
  workExperience: true,
  cvFileName: true,
  createdAt: true,
  updatedAt: true,
} as const;

app.get('/api/candidates', async (req: Request, res: Response) => {
  const q = req.query as Record<string, string | undefined>;
  const parsed = parseCandidateListQuery(q);
  if (!parsed.ok) {
    return res.status(400).json({ errors: parsed.errors });
  }

  const { params } = parsed;
  const where = candidateWhereFromQuery(params);
  const skip = (params.page - 1) * params.pageSize;

  try {
    const [rawItems, total] = await Promise.all([
      prisma.candidate.findMany({
        where,
        select: candidateListSelect,
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        skip,
        take: params.pageSize,
      }),
      prisma.candidate.count({ where }),
    ]);

    const items = rawItems.map(({ cvFileName, ...rest }) => ({
      ...rest,
      hasCv: Boolean(cvFileName),
    }));

    const totalPages = Math.max(1, Math.ceil(total / params.pageSize));

    return res.json({
      items,
      page: params.page,
      pageSize: params.pageSize,
      total,
      totalPages,
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({
      error: 'No se pudo cargar el listado de candidatos.',
    });
  }
});

function runCvUpload(req: Request, res: Response, next: NextFunction) {
  upload.single('cv')(req, res, (err: unknown) => {
    if (err) {
      const message = err instanceof Error ? err.message : 'Error al subir el archivo.';
      return res.status(400).json({ error: message });
    }
    next();
  });
}

app.post('/api/candidates', runCvUpload, async (req: Request, res: Response) => {
  const parsed = validateCandidateBody(req.body as Record<string, unknown>);
  if (!parsed.ok) {
    return res.status(400).json({ errors: parsed.errors });
  }

  const { data } = parsed;
  const file = req.file;

  try {
    const candidate = await prisma.candidate.create({
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone ?? null,
        address: data.address ?? null,
        education: data.education ?? null,
        workExperience: data.workExperience ?? null,
        cvFileName: file?.originalname ?? null,
        cvMimeType: file?.mimetype ?? null,
        cvFilePath: file ? path.relative(path.join(__dirname, '..'), file.path) : null,
      },
    });

    return res.status(201).json({
      message: 'El candidato ha sido añadido correctamente al sistema.',
      id: candidate.id,
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return res.status(409).json({
        error: 'Ya existe un candidato con este correo electrónico.',
      });
    }
    console.error(e);
    return res.status(500).json({
      error: 'No se pudo guardar el candidato. Inténtelo de nuevo más tarde.',
    });
  }
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Error interno del servidor.' });
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
  });
}
