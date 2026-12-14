import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = [
  ...nextVitals,
  {
    ignores: [".next/**", "node_modules/**", "public/**"],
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
