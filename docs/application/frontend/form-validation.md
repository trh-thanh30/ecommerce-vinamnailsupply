# 📋 Form Validation — react-hook-form + Zod

Kết hợp **react-hook-form** (hiệu năng cao, minimal re-render) với **Zod** (schema validation TypeScript-first).

---

## Cài đặt

```bash
pnpm add react-hook-form zod @hookform/resolvers
```

---

## 1. Tạo Schema với Zod

```ts
// schemas/user.schema.ts
import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Email không hợp lệ').min(1, 'Bắt buộc nhập email'),
  password: z.string().min(8, 'Mật khẩu ít nhất 8 ký tự'),
  remember: z.boolean().optional(),
});

export const registerSchema = z
  .object({
    name: z.string().min(2, 'Tên ít nhất 2 ký tự').max(50),
    email: z.string().email('Email không hợp lệ'),
    password: z
      .string()
      .min(8, 'Ít nhất 8 ký tự')
      .regex(/[A-Z]/, 'Phải có ít nhất 1 chữ hoa')
      .regex(/[0-9]/, 'Phải có ít nhất 1 số'),
    confirmPassword: z.string(),
    role: z.enum(['admin', 'staff', 'customer']).default('customer'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Mật khẩu không khớp',
    path: ['confirmPassword'],
  });

// Infer type từ schema
export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
```

---

## 2. `useForm` — Form cơ bản

```tsx
'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, LoginFormData } from '@/schemas/user.schema';

export function LoginForm() {
  const {
    register, // kết nối input với form
    handleSubmit, // wrap submit handler
    formState: { errors, isSubmitting, isValid },
    reset, // reset về giá trị ban đầu
    watch, // theo dõi giá trị field
    setValue, // set giá trị thủ công
    setError, // set lỗi từ server
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      remember: false,
    },
    mode: 'onBlur', // validate khi blur (hoặc 'onChange' | 'onSubmit')
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      await loginUser(data);
      reset();
    } catch (error) {
      // Set lỗi từ server về field cụ thể
      setError('email', { message: 'Email hoặc mật khẩu không đúng' });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label className="text-sm font-medium">Email</label>
        <input
          {...register('email')}
          type="email"
          className="w-full mt-1 px-3 py-2 border rounded-md"
          placeholder="email@example.com"
        />
        {errors.email && <p className="text-sm text-destructive mt-1">{errors.email.message}</p>}
      </div>

      <div>
        <label className="text-sm font-medium">Mật khẩu</label>
        <input
          {...register('password')}
          type="password"
          className="w-full mt-1 px-3 py-2 border rounded-md"
        />
        {errors.password && (
          <p className="text-sm text-destructive mt-1">{errors.password.message}</p>
        )}
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input {...register('remember')} type="checkbox" />
        Ghi nhớ đăng nhập
      </label>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-2 bg-primary text-primary-foreground rounded-md disabled:opacity-50"
      >
        {isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
      </button>
    </form>
  );
}
```

---

## 3. `useFieldArray` — Danh sách động

```tsx
import { useForm, useFieldArray } from 'react-hook-form';
import { z } from 'zod';

const orderSchema = z.object({
  customer: z.string().min(1),
  items: z
    .array(
      z.object({
        productId: z.string().min(1, 'Chọn sản phẩm'),
        quantity: z.number().min(1, 'Số lượng ít nhất 1').max(999),
        price: z.number().min(0),
      }),
    )
    .min(1, 'Phải có ít nhất 1 sản phẩm'),
});

type OrderFormData = z.infer<typeof orderSchema>;

export function OrderForm() {
  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<OrderFormData>({
    resolver: zodResolver(orderSchema),
    defaultValues: { customer: '', items: [{ productId: '', quantity: 1, price: 0 }] },
  });

  const { fields, append, remove, move } = useFieldArray({
    control,
    name: 'items',
  });

  const items = watch('items');
  const total = items.reduce((sum, item) => sum + item.quantity * item.price, 0);

  return (
    <form onSubmit={handleSubmit(console.log)} className="space-y-4">
      <input {...register('customer')} placeholder="Tên khách hàng" />

      {fields.map((field, index) => (
        <div key={field.id} className="flex gap-2 items-start">
          <input {...register(`items.${index}.productId`)} placeholder="Mã sản phẩm" />
          <input
            {...register(`items.${index}.quantity`, { valueAsNumber: true })}
            type="number"
            min={1}
          />
          <input
            {...register(`items.${index}.price`, { valueAsNumber: true })}
            type="number"
            step="0.01"
          />
          <button type="button" onClick={() => remove(index)}>
            ✕
          </button>
          {errors.items?.[index]?.productId && (
            <p className="text-destructive text-xs">{errors.items[index].productId.message}</p>
          )}
        </div>
      ))}

      <button type="button" onClick={() => append({ productId: '', quantity: 1, price: 0 })}>
        + Thêm sản phẩm
      </button>

      <p className="font-semibold">Tổng: {total.toLocaleString('vi-VN')}đ</p>
      <button type="submit">Tạo đơn hàng</button>
    </form>
  );
}
```

---

## 4. Kết hợp với shadcn/ui

```tsx
// Dùng shadcn Form components (đã wrap react-hook-form)
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export function LoginFormShadcn() {
  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input placeholder="email@example.com" {...field} />
              </FormControl>
              <FormMessage /> {/* tự hiển thị lỗi */}
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Mật khẩu</FormLabel>
              <FormControl>
                <Input type="password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
          Đăng nhập
        </Button>
      </form>
    </Form>
  );
}
```

---

## 5. Kết hợp với TanStack Query (submit form → API)

```tsx
export function CreateProductForm() {
  const queryClient = useQueryClient();

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
  });

  const { mutate, isPending } = useMutation({
    mutationFn: productService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      form.reset();
      toast.success('Tạo sản phẩm thành công!');
    },
    onError: (error) => {
      form.setError('root', { message: error.message });
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit((data) => mutate(data))}>
        {/* fields */}
        {form.formState.errors.root && (
          <p className="text-destructive">{form.formState.errors.root.message}</p>
        )}
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Đang tạo...' : 'Tạo sản phẩm'}
        </Button>
      </form>
    </Form>
  );
}
```

---

## 6. Zod — Các validator thường dùng

```ts
import { z } from 'zod';

// String
z.string().min(1).max(100).trim();
z.string().email().url().uuid();
z.string().regex(/^[0-9]{10}$/, 'Số điện thoại không hợp lệ');

// Number
z.number().min(0).max(1_000_000);
z.number().int('Phải là số nguyên').positive();

// Optional & nullable
z.string().optional(); // string | undefined
z.string().nullable(); // string | null
z.string().nullish(); // string | null | undefined

// Enum
z.enum(['active', 'inactive', 'pending']);

// Date
z.coerce.date().min(new Date(), 'Ngày phải trong tương lai');

// Array
z.array(z.string()).min(1).max(10);

// Transform (chuẩn hóa data)
z.string()
  .trim()
  .toLowerCase()
  .transform((v) => v.replace(/\s+/g, '-'));

// Conditional (superRefine)
const schema = z
  .object({
    type: z.enum(['percent', 'fixed']),
    value: z.number(),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'percent' && data.value > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.too_big,
        maximum: 100,
        inclusive: true,
        type: 'number',
        path: ['value'],
        message: 'Phần trăm không thể vượt quá 100',
      });
    }
  });
```

---

## Tóm tắt

| Tình huống           | Dùng                                    |
| -------------------- | --------------------------------------- |
| Form đơn giản        | `useForm` + `zodResolver`               |
| Danh sách items động | `useFieldArray`                         |
| Tích hợp shadcn/ui   | `FormField` + `FormMessage`             |
| Submit lên API       | `useMutation` + `form.setError('root')` |
| Validate phức tạp    | `.refine()` hoặc `.superRefine()`       |
| Chuẩn hóa dữ liệu    | `.transform()` hoặc `.coerce`           |
