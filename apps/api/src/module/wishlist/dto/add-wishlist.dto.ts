import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class AddWishListDto {
  @IsString()
  @IsNotEmpty({
    message: 'Product id is required',
  })
  product_id: string;

  @IsOptional()
  variant_id: string;
}
