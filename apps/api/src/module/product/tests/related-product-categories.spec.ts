import { buildRelatedCategoryBuckets } from '../use-cases/related-product-categories';

describe('buildRelatedCategoryBuckets', () => {
  it('prioritizes the current subtree, siblings, then each outer ancestor level', () => {
    const buckets = buildRelatedCategoryBuckets(
      [
        { id: 'root', parent_id: null, sort_order: 1 },
        { id: 'current-parent', parent_id: 'root', sort_order: 1 },
        { id: 'outer-sibling', parent_id: 'root', sort_order: 2 },
        { id: 'outer-child', parent_id: 'outer-sibling', sort_order: 1 },
        { id: 'current', parent_id: 'current-parent', sort_order: 1 },
        { id: 'current-child', parent_id: 'current', sort_order: 1 },
        { id: 'same-level', parent_id: 'current-parent', sort_order: 2 },
        { id: 'same-level-child', parent_id: 'same-level', sort_order: 1 },
        { id: 'another-root', parent_id: null, sort_order: 2 },
      ],
      'current',
    );

    expect(buckets).toEqual([
      ['current'],
      ['current-child'],
      ['same-level'],
      ['same-level-child'],
      ['current-parent'],
      ['outer-sibling'],
      ['outer-child'],
      ['root'],
      ['another-root'],
    ]);
  });

  it('returns no category buckets when the product category is unavailable', () => {
    expect(
      buildRelatedCategoryBuckets(
        [{ id: 'available', parent_id: null, sort_order: 0 }],
        'missing',
      ),
    ).toEqual([]);
  });
});
