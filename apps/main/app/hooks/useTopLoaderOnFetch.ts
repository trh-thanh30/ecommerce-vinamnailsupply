'use client';

import { useEffect, useRef } from 'react';
import { useTopLoader } from 'nextjs-toploader';

export function useTopLoaderOnFetch(isFetching: boolean) {
  const loaderRef = useRef(useTopLoader());

  useEffect(() => {
    if (!isFetching) {
      return;
    }

    const loader = loaderRef.current;
    loader.start();

    return () => {
      loader.done();
    };
  }, [isFetching]);
}
