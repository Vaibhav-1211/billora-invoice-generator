## Summary

<!-- Describe what this PR changes and why. -->

## Related Issues / Docs

<!-- Link related issues or updated documentation files, if any. -->

## Type of Change

- [ ] Bug fix
- [ ] New feature
- [ ] Refactor / cleanup
- [ ] Documentation update
- [ ] Build / configuration change

## Verification Checklist

- [ ] `cd backend && npm run build` passes without TypeScript errors
- [ ] `cd frontend && npm run build` passes without TypeScript or Vite build errors
- [ ] Verified affected manual flows from [docs/TESTING.md](../docs/TESTING.md) (validation, rounding, snapshot immutability, PDF rendering, responsive layout)
- [ ] If calculation rules changed, both `frontend/src/utils/calculations.ts` and `backend/src/controllers/invoiceController.ts` are updated consistently
- [ ] Documentation (`README.md` / `docs/`) updated if API, schema, setup, or UI behavior changed
- [ ] No secrets, `.env` files, `node_modules/`, or `dist/` artifacts included
