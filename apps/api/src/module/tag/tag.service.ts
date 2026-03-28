import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Tag } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { toSlug } from 'common/helpers/string.util';
import { CreateTagDto } from './dto/create-tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';

@Injectable()
export class TagService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateTagDto): Promise<Tag> {
    const slug = dto.slug || toSlug(dto.name);

    const existing = await this.prisma.tag.findFirst({
      where: {
        OR: [{ name: dto.name }, { slug }],
      },
    });

    if (existing) {
      throw new ConflictException(
        `Tag with name "${dto.name}" or slug "${slug}" already exists`,
      );
    }

    return this.prisma.tag.create({
      data: {
        ...dto,
        slug,
      },
    });
  }

  async findAll(query: { skip?: number; take?: number; q?: string }) {
    const { skip, take, q } = query;
    const where = q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' as const } },
            { description: { contains: q, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [data, total] = await Promise.all([
      this.prisma.tag.findMany({
        where,
        skip: skip ? Number(skip) : undefined,
        take: take ? Number(take) : undefined,
        orderBy: { created_at: 'desc' },
      }),
      this.prisma.tag.count({ where }),
    ]);

    return {
      data,
      pagination: {
        total,
        page: skip ? Math.floor(skip / (take || 10)) + 1 : 1,
        limit: take || 10,
        totalPages: take ? Math.ceil(total / take) : 1,
      },
    };
  }

  async findOne(id: string): Promise<Tag> {
    const tag = await this.prisma.tag.findUnique({
      where: { id },
    });

    if (!tag) {
      throw new NotFoundException('Tag not found');
    }

    return tag;
  }

  async update(id: string, dto: UpdateTagDto): Promise<Tag> {
    const tag = await this.findOne(id);

    if (dto.name || dto.slug) {
      const slug = dto.slug || (dto.name ? toSlug(dto.name) : tag.slug);
      const existing = await this.prisma.tag.findFirst({
        where: {
          id: { not: id },
          OR: [...(dto.name ? [{ name: dto.name }] : []), { slug }],
        },
      });

      if (existing) {
        throw new ConflictException(
          `Tag with target name or slug already exists`,
        );
      }

      dto.slug = slug;
    }

    return this.prisma.tag.update({
      where: { id },
      data: dto as Prisma.TagUpdateInput,
    });
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.prisma.tag.delete({
      where: { id },
    });
  }

  /**
   * Helper function for Product service to auto-create tags from array of strings
   */
  async findOrCreateTags(tagNames: string[]): Promise<Tag[]> {
    if (!tagNames || tagNames.length === 0) return [];

    const tags: Tag[] = [];
    for (const name of tagNames) {
      const trimmed = name.trim();
      if (!trimmed) continue;

      const slug = toSlug(trimmed);
      let tag = await this.prisma.tag.findFirst({
        where: { OR: [{ name: trimmed }, { slug }] },
      });

      if (!tag) {
        tag = await this.prisma.tag.create({
          data: { name: trimmed, slug },
        });
      }
      tags.push(tag);
    }

    // Return unique tags
    const uniqueTags = Array.from(
      new Map(tags.map((item) => [item.id, item])).values(),
    );
    return uniqueTags;
  }
}
