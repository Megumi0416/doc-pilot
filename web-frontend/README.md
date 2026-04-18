# web-frontend

Doc Pilot 产品前台前端工程，独立于 `admin-frontend`，用于承载面向外部用户的页面与后续业务端能力。

## 技术栈

- Vite
- React 18
- TypeScript
- Tailwind CSS

## 开发

```bash
npm install
npm run dev
```

默认开发端口为 `3001`，`/api` 请求会代理到 `http://localhost:8080`。前台业务接口应使用 `/api/v1/**` 命名空间。

## 构建

```bash
npm run build
```
