import { CursorPaginatedResponse } from '../success';

describe('CursorPaginatedResponse', () => {
  it('serializes cursor metadata at the top level', () => {
    const response = CursorPaginatedResponse.from(
      [{ id: 'product-1' }],
      15,
      20,
      'cursor-2',
      true,
      'Products retrieved successfully',
    );

    expect(response.toJSON()).toMatchObject({
      success: true,
      data: [{ id: 'product-1' }],
      pagination: {
        limit: 15,
        total: 20,
        nextCursor: 'cursor-2',
        hasNextPage: true,
      },
    });
  });
});
