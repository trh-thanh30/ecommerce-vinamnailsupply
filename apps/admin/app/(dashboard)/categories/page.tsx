import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Folder, Layers, MoreHorizontal, Plus, Search } from 'lucide-react';

const categories = [
  {
    id: '1',
    name: 'Menswear',
    slug: 'menswear',
    products: 24,
    subcategories: 5,
    status: 'Active',
  },
  {
    id: '2',
    name: 'Womenswear',
    slug: 'womenswear',
    products: 42,
    subcategories: 8,
    status: 'Active',
  },
  {
    id: '3',
    name: 'Accessories',
    slug: 'accessories',
    products: 15,
    subcategories: 2,
    status: 'Active',
  },
  {
    id: '4',
    name: 'Footwear',
    slug: 'footwear',
    products: 18,
    subcategories: 3,
    status: 'Active',
  },
];

export default function CategoriesPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Categories</h2>
          <p className="text-muted-foreground">
            Organize your products into hierarchical collections.
          </p>
        </div>
        <Button className="flex items-center gap-2">
          <Plus className="h-4 w-4" /> Create Category
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search categories..." className="pl-8" />
            </div>
            <Button variant="outline" size="sm" className="flex items-center gap-2">
              <Layers className="h-4 w-4" /> Tree View
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="relative w-full overflow-auto">
            <table className="w-full caption-bottom text-sm">
              <thead className="[&_tr]:border-b">
                <tr className="border-b transition-colors hover:bg-muted/50">
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Category Name
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Slug
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Products
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Subcategories
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Status
                  </th>
                  <th className="h-12 px-4 align-middle font-medium text-muted-foreground text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="[&_tr:last-child]:border-0">
                {categories.map((category) => (
                  <tr key={category.id} className="border-b transition-colors hover:bg-muted/50">
                    <td className="p-4 align-middle">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded bg-primary/10 flex items-center justify-center">
                          <Folder className="h-4 w-4 text-primary" />
                        </div>
                        <span className="font-medium">{category.name}</span>
                      </div>
                    </td>
                    <td className="p-4 align-middle text-muted-foreground font-mono text-xs">
                      {category.slug}
                    </td>
                    <td className="p-4 align-middle font-medium">{category.products}</td>
                    <td className="p-4 align-middle">{category.subcategories}</td>
                    <td className="p-4 align-middle">
                      <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-emerald-100 text-emerald-700">
                        {category.status}
                      </span>
                    </td>
                    <td className="p-4 align-middle text-right">
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
