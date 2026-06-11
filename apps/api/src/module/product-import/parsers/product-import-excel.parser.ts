import { Injectable } from '@nestjs/common';
import { ExcelImportParser } from 'app/common/importing/excel-import.parser';

@Injectable()
export class ProductImportExcelParser extends ExcelImportParser {}
