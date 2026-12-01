# 版本规则

每次更新并重新打包 `.mod`，**必须**提升版本号，不能复用旧版本号。

当前版本：`0.75.38`

## 发包检查清单

1. `js/ccc.js` 的 `S.version`
2. `boot.json` 的 `version`
3. `README.txt` 标题 / 本版本说明 / 测试命令
4. `.mod` 文件夹名
5. `.mod.zip` 文件名
6. `tools/verify-0.9.js` 不带参数时测最新版；也可显式传版本
7. 跑一遍核心测试（当前 590 条）
8. 确认 zip 里的 `S.version` 和新包一致
9. **用 `tools/pack.py` 打包，不要用 `Compress-Archive`**；检查 zip 条目没有反斜杠
10. 根目录 `ASSETS-NOTICE.md` 存在；GitHub 发布时与 mod 根目录一致

```bash
cd D:\zaxiang\sese\CoT-ModLoader-v0.8.5e-v2.101.1\0.85e\CampusCockChase
python tools/pack.py 0.75.38
```

`pack.py` 不带参数会自动取最新的 `CampusCockChase-v*.mod`。

版本递增规则：

- 修 bug / UI 小改：`0.17.x` → `0.17.x+1`
- 新功能：`0.17.x` → `0.25.1`
- 不兼容旧档：提升 minor 或 major，并在 README 写清楚
