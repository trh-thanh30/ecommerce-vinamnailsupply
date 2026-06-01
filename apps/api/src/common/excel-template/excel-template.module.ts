import { Global, Module } from '@nestjs/common';
import { ExcelTemplateService } from './excel-template.service';

/**
 * Module cung cấp ExcelTemplateService cho toàn bộ ứng dụng.
 *
 * Vì được đánh dấu @Global(), chỉ cần import vào AppModule một lần.
 * Các module khác (Product, Category, Brand...) tự động inject
 * ExcelTemplateService thông qua DI mà không cần import lại.
 *
 * @example
 * // Dùng trong use-case hoặc service:
 * constructor(private readonly excelTemplateService: ExcelTemplateService) {}
 *
 * const buffer = await this.excelTemplateService.buildWorkbook(data, columns, config);
 */
@Global()
@Module({
  providers: [ExcelTemplateService],
  exports: [ExcelTemplateService],
})
export class ExcelTemplateModule {}
