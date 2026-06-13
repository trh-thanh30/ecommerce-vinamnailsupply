import { CategoryImportMapper } from '../category-import.mapper';

describe('CategoryImportMapper', () => {
  it('infers mapping and derives name and parent path from full path', () => {
    const mapper = new CategoryImportMapper();
    const mapping = mapper.inferMapping([
      'category_path',
      'description',
      'image_url',
      'status',
    ]);

    const [item] = mapper.mapRows(
      [
        {
          row_number: 2,
          values: {
            category_path: 'Gel Polish > DND > DC',
            description: 'Long wear gel',
            image_url: 'https://assets.example.test/cat.jpg',
            status: 'active',
          },
        },
      ],
      mapping,
    );

    expect(item.category).toEqual(
      expect.objectContaining({
        name: 'DC',
        parent_path: 'Gel Polish > DND',
        full_path: 'Gel Polish > DND > DC',
        description: 'Long wear gel',
        image_url: 'https://assets.example.test/cat.jpg',
        is_active: true,
      }),
    );
  });

  it('infers exported category_tree as the full category path', () => {
    const mapper = new CategoryImportMapper();
    const mapping = mapper.inferMapping(['category_tree']);

    const [item] = mapper.mapRows(
      [
        {
          row_number: 2,
          values: {
            category_tree: 'Nails > Gel Polish > DND',
          },
        },
      ],
      mapping,
    );

    expect(item.category).toEqual(
      expect.objectContaining({
        name: 'DND',
        parent_path: 'Nails > Gel Polish',
        full_path: 'Nails > Gel Polish > DND',
      }),
    );
  });

  it('supports alternative path separators like comma and semicolon', () => {
    const mapper = new CategoryImportMapper();
    const mapping = mapper.inferMapping(['category_path']);

    const [itemComma] = mapper.mapRows(
      [
        {
          row_number: 2,
          values: {
            category_path: 'Gel Polish, DND, DC',
          },
        },
      ],
      mapping,
    );

    expect(itemComma.category).toEqual(
      expect.objectContaining({
        name: 'DC',
        parent_path: 'Gel Polish > DND',
        full_path: 'Gel Polish, DND, DC',
      }),
    );

    const [itemSemicolon] = mapper.mapRows(
      [
        {
          row_number: 3,
          values: {
            category_path: 'Gel Polish; DND; DC',
          },
        },
      ],
      mapping,
    );

    expect(itemSemicolon.category).toEqual(
      expect.objectContaining({
        name: 'DC',
        parent_path: 'Gel Polish > DND',
        full_path: 'Gel Polish; DND; DC',
      }),
    );
  });
});
