解压 data 到 docker-compose.deploy.yml 同级目录下
修改data/API_SERVER_PORT可修改Hermes API端口
但是建议仅修改docker映射出来的端口号即可。
即dashboard和gateway容器的端口号，如25000:24000
需要在 docker-compose.deploy.yml 同级目录下创建一个workspace文件夹。
你可以复制整个 hermes-rebuild-docker 文件夹到其他地方进行docker部署，不一定在源码目录。

启动命令docker compose -f docker-compose.deploy.yml up -d
终止命令docker compose -f docker-compose.deploy.yml down

记得单台设备部署多个实例需要修改：
name: hermes-prod
services.gateway.container_name
services.dashboard.container_name