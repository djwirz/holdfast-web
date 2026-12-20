// The parts' tags in JSX. Each takes its own properties, typed from the element's class, so a
// misspelt or invented attribute is a type error. The package already adds the tags to
// HTMLElementTagNameMap.
import type { PbAnnouncer, PbButton, PbStatePill } from '@djwirzz/components';
import type { DetailedHTMLProps, HTMLAttributes } from 'react';

type Element<T, K extends keyof T> = DetailedHTMLProps<HTMLAttributes<T>, T> & Partial<Pick<T, K>>;

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'pb-state-pill': Element<PbStatePill, 'state' | 'label'>;
      'pb-button': Element<
        PbButton,
        'type' | 'variant' | 'disabled' | 'loading' | 'name' | 'value'
      >;
      'pb-announcer': Element<PbAnnouncer, 'visible'>;
    }
  }
}
