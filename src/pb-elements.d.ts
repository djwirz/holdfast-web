// The parts' tags in JSX. Each takes its own properties, typed from the element's class, so a
// misspelt or invented attribute is a type error. The package already adds the tags to
// HTMLElementTagNameMap.
import type {
  PbAnnouncer,
  PbButton,
  PbCountdown,
  PbField,
  PbLivePrice,
  PbStatePill,
} from '@djwirzz/components';
import type { DetailedHTMLProps, HTMLAttributes } from 'react';

type Tag<T, K extends keyof T> = DetailedHTMLProps<HTMLAttributes<T>, T> & Partial<Pick<T, K>>;

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'pb-state-pill': Tag<PbStatePill, 'state' | 'label'>;
      'pb-button': Tag<PbButton, 'type' | 'variant' | 'disabled' | 'loading' | 'name' | 'value'>;
      'pb-field': Tag<
        PbField,
        | 'label'
        | 'hint'
        | 'error'
        | 'type'
        | 'name'
        | 'value'
        | 'required'
        | 'disabled'
        | 'inputmode'
        | 'autocomplete'
        | 'pattern'
      >;
      'pb-countdown': Tag<PbCountdown, 'target' | 'from' | 'mode' | 'state' | 'ended' | 'now'>;
      'pb-live-price': Tag<PbLivePrice, 'value' | 'empty' | 'label' | 'state' | 'outcome'> & {
        'empty-text'?: string;
      };
      'pb-announcer': Tag<PbAnnouncer, 'visible'>;
    }
  }
}
