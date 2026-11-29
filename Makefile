.PHONY: all help dev dev-server dev-web build build-server build-web clean migrate import test

help:
	@echo "KotobaBook 开发任务指令:"
	@echo "  make dev          - 提示启动开发环境指令"
	@echo "  make dev-server   - 启动 Go API 后端服务 (端口 :8080)"
	@echo "  make dev-web      - 启动前端 Bun + Vite 开发服务 (端口 :3000)"
	@echo "  make build        - 构建前后端生产产物"
	@echo "  make build-server - 编译 Go 服务端二进制 (server/bin/)"
	@echo "  make build-web    - 构建前端静态资源 (web/dist/)"
	@echo "  make migrate      - 执行 SQLite 数据库迁移"
	@echo "  make import       - 使用 Admin CLI 校验并导入示例课程数据"
	@echo "  make clean        - 清理构建产物与临时文件"

dev:
	@echo "请在两个终端分别运行以下命令："
	@echo "  终端 1 (后端): make dev-server"
	@echo "  终端 2 (前端): make dev-web"

dev-server:
	cd server && go run ./cmd/api -port 8080 -db data/lexfold.db -migrations migrations

dev-web:
	cd web && bun dev

build-server:
	cd server && mkdir -p bin && go build -o bin/api ./cmd/api && go build -o bin/admin ./cmd/admin

build-web:
	cd web && bun run build

build: build-server build-web

migrate:
	cd server && go run ./cmd/admin migrate -migrations migrations -db data/lexfold.db

import:
	cd server && go run ./cmd/admin import -file ../contracts/fixtures/curriculum-example.json -schema ../contracts/curriculum.schema.json -db data/lexfold.db

clean:
	rm -rf server/bin web/dist server/data/*.db*
