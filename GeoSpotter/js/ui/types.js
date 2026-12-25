// The two types of a species (data/types.js) as chips, the same on every screen: its role in its own colour, and how to photograph
// it in the black of a camera. Style: .type in css/controls.css.

import { svgIcon } from '../data/icons.js';
import { APPROACHES, ROLES } from '../data/types.js';
import { esc } from './format.js';

const chip = (cls, { icon, label }, { color = '', data = '', size = 16 } = {}) => {
  const tag = data ? 'button type="button"' : 'span';
  return `<${tag} class="type ${cls}"${color && ` style="--c:${color}"`}${data && ` ${data}`}>${svgIcon(icon, { size })}${esc(label)}</${data ? 'button' : 'span'}>`;
};

/** What it does for the rest of nature. data: an attribute that makes it a button ('data-role="hunter"'). */
export const roleChip = ({ role }, data = '') => chip('type-role', ROLES[role], { color: ROLES[role].color, data });

/** How you photograph it: the mode on a camera. */
export const approachChip = ({ approach }) => chip('type-approach', { icon: APPROACHES[approach].icon, label: APPROACHES[approach].mode });
