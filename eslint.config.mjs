import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = [
  ...nextVitals,
  {
    // components/liquid-glass/** 是 liquidglass.onemorethink.dev 的上游源码，
    // 按其规则逐字复制、不本地修改，故整目录排除 lint（MIT，见该目录 LICENSE.md）。
    ignores: [".next/**", "node_modules/**", "public/**", "components/liquid-glass/**"],
  },
  {
    // Next 16 新增的 react-hooks 规则：现有 12 处均为弹窗打开/挂载时同步
    // 表单状态的既有模式，升级轮次不改行为，先降为 warn 保留可见性。
    rules: {
      "react-hooks/set-state-in-effect": "warn",
    },
  },
];

export default eslintConfig;
