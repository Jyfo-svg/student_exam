import{r as e}from"./rolldown-runtime-BLXQ4ufn.js";import{Gt as t,Sn as n,Xn as r}from"./index-Hp4vmwTU.js";function i(e,n){return t.reduce((t,r)=>{let i=e[`${r}1`],a=e[`${r}3`],o=e[`${r}6`],s=e[`${r}7`];return Object.assign(Object.assign({},t),n(r,{lightColor:i,lightBorderColor:a,darkColor:o,textColor:s}))},{})}var a=t.map(e=>`${e}-inverse`),o=[`success`,`processing`,`error`,`default`,`warning`];function s(e,r=!0){return r?[].concat(n(a),n(t)).includes(e):t.includes(e)}function c(e){return o.includes(e)}var l=e(r()),u=(0,l.createContext)({});function d(e){var t,n,r=``;if(typeof e==`string`||typeof e==`number`)r+=e;else if(typeof e==`object`){if(Array.isArray(e)){var i=e.length;for(t=0;t<i;t++)e[t]&&(n=d(e[t]))&&(r&&(r+=` `),r+=n)}else for(n in e)e[n]&&(r&&(r+=` `),r+=n)}return r}function f(){for(var e,t,n=0,r=``,i=arguments.length;n<i;n++)(e=arguments[n])&&(t=d(e))&&(r&&(r+=` `),r+=t);return r}var p=`data-rc-order`,m=`data-rc-priority`,h=`rc-util-key`,g=new Map;function _(){return!!(typeof window<`u`&&window.document&&window.document.createElement)}function v(e,t){if(!e||!t)return!1;if(e.contains)return e.contains(t);let n=t;for(;n;){if(n===e)return!0;n=n.parentNode}return!1}function y({mark:e}={}){return e?e.startsWith(`data-`)?e:`data-${e}`:h}function b(e){return e.attachTo?e.attachTo:document.querySelector(`head`)||document.body}function x(e){return e===`queue`?`prependQueue`:e?`prepend`:`append`}function S(e){return Array.from((g.get(e)||e).children).filter(e=>e.tagName===`STYLE`)}function C(e,t={}){if(!_())return null;let{csp:n,prepend:r,priority:i=0}=t,a=x(r),o=a===`prependQueue`,s=document.createElement(`style`);s.setAttribute(p,a),o&&i&&s.setAttribute(m,`${i}`),n?.nonce&&(s.nonce=n.nonce),s.innerHTML=e;let c=b(t),{firstChild:l}=c;if(r){if(o){let e=(t.styles||S(c)).filter(e=>{if(![`prepend`,`prependQueue`].includes(e.getAttribute(p)))return!1;let t=Number(e.getAttribute(m)||0);return i>=t});if(e.length)return c.insertBefore(s,e[e.length-1].nextSibling),s}c.insertBefore(s,l)}else c.appendChild(s);return s}function w(e,t={}){let{styles:n}=t;return n||=S(b(t)),n.find(n=>n.getAttribute(y(t))===e)}function T(e,t){let n=g.get(e);if(!n||!v(document,n)){let n=C(``,t);if(!n)return;let{parentNode:r}=n;g.set(e,r),e.removeChild(n)}}function E(e,t,n={}){if(!_())return null;let r=b(n),i=S(r),a={...n,styles:i};T(r,a);let o=w(t,a);if(o)return a.csp?.nonce&&o.nonce!==a.csp.nonce&&(o.nonce=a.csp.nonce),o.innerHTML!==e&&(o.innerHTML=e),o;let s=C(e,a);return s?.setAttribute(y(a),t),s}function D(e){return e?.getRootNode?.()}function O(e){let t=D(e);return typeof ShadowRoot<`u`&&t instanceof ShadowRoot?t:null}var k={};function A(e,t){e||k[t]||(k[t]=!0)}function j(e){return e.replace(/-(.)/g,(e,t)=>t.toUpperCase())}function M(e,t){A(e,`[@ant-design/icons] ${t}`)}function N(e){return typeof e==`object`&&!!e&&typeof e.name==`string`&&typeof e.theme==`string`&&(typeof e.icon==`object`||typeof e.icon==`function`)}function P(e={}){return Object.keys(e).reduce((t,n)=>{let r=e[n];return n===`class`?(t.className=r,delete t.class):(delete t[n],t[j(n)]=r),t},{})}function F(e,t,n){return n?l.createElement(e.tag,{key:t,...P(e.attrs),...n},(e.children||[]).map((n,r)=>F(n,`${t}-${e.tag}-${r}`))):l.createElement(e.tag,{key:t,...P(e.attrs)},(e.children||[]).map((n,r)=>F(n,`${t}-${e.tag}-${r}`)))}var I=`
.anticon {
  display: inline-flex;
  align-items: center;
  color: inherit;
  font-style: normal;
  line-height: 0;
  text-align: center;
  text-transform: none;
  vertical-align: -0.125em;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.anticon > * {
  line-height: 1;
}

.anticon svg {
  display: inline-block;
  vertical-align: inherit;
}

.anticon::before {
  display: none;
}

.anticon .anticon-icon {
  display: block;
}

.anticon[tabindex] {
  cursor: pointer;
}

.anticon-spin {
  -webkit-animation: loadingCircle 1s infinite linear;
  animation: loadingCircle 1s infinite linear;
}

@-webkit-keyframes loadingCircle {
  100% {
    -webkit-transform: rotate(360deg);
    transform: rotate(360deg);
  }
}

@keyframes loadingCircle {
  100% {
    -webkit-transform: rotate(360deg);
    transform: rotate(360deg);
  }
}
`,L=e=>{let{csp:t,prefixCls:n,layer:r,zeroRuntime:i}=(0,l.useContext)(u),a=I;n&&(a=a.replace(/anticon/g,n)),r&&(a=`@layer ${r} {\n${a}\n}`),(0,l.useEffect)(()=>{if(i)return;let n=O(e.current);E(a,`@ant-design-icons`,{prepend:!r,csp:t,attachTo:n})},[])},R=e=>{let{icon:t,className:n,onClick:r,style:i,primaryColor:a,secondaryColor:o,...s}=e,c=l.useRef(null);if(L(c),M(N(t),`icon should be icon definiton, but got ${typeof t}`),!N(t))return null;let u=t;return F(u.icon,`svg-${u.name}`,{className:n,onClick:r,style:i,"data-icon":u.name,width:`1em`,height:`1em`,fill:`currentColor`,"aria-hidden":`true`,...s,ref:c})};R.displayName=`IconReact`;function z(){return z=Object.assign?Object.assign.bind():function(e){for(var t=1;t<arguments.length;t++){var n=arguments[t];for(var r in n)Object.prototype.hasOwnProperty.call(n,r)&&(e[r]=n[r])}return e},z.apply(this,arguments)}var B=l.forwardRef((e,t)=>{let{className:n,icon:r,spin:i,rotate:a,tabIndex:o,onClick:s,twoToneColor:c,...d}=e,{prefixCls:p=`anticon`,rootClassName:m}=l.useContext(u);if(M(N(r),`icon should be icon definiton, but got ${typeof r}`),!N(r))return null;let h=f(m,p,{[`${p}-${r.name}`]:!!r.name,[`${p}-spin`]:!!i||r.name===`loading`},n),g=o;g===void 0&&s&&(g=-1);let _=a?{msTransform:`rotate(${a}deg)`,transform:`rotate(${a}deg)`}:void 0;return l.createElement(`span`,z({role:`img`,"aria-label":r.name},d,{ref:t,tabIndex:g,onClick:s,className:h}),l.createElement(R,{icon:r,style:_}))});export{i,s as n,c as r,B as t};