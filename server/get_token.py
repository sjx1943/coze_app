import os
import sys
import json

# 在导入任何库之前，强制清除所有代理环境变量
proxies_to_unset = [
    'http_proxy', 'https_proxy', 'all_proxy',
    'HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY'
]
for proxy in proxies_to_unset:
    if proxy in os.environ:
        del os.environ[proxy]

from cozepy import JWTOAuthApp

client_id = os.getenv("COZE_CLIENT_ID")
private_key = os.getenv("COZE_PRIVATE_KEY")
public_key_id = os.getenv("COZE_PUBLIC_KEY_ID")
base_url = os.getenv("COZE_API_BASE")

if not all([client_id, private_key, public_key_id, base_url]):
    print("错误：缺少一个或多个必要的环境变量。", file=sys.stderr)
    sys.exit(1)

try:
    jwt_oauth_app = JWTOAuthApp(
        client_id=client_id,
        private_key=private_key,
        public_key_id=public_key_id,
        base_url=base_url,
    )
    
    # 请求一个长时效的 token
    oauth_token = jwt_oauth_app.get_access_token(ttl=86399)
    
    token_data = {
        "access_token": oauth_token.access_token,
        "expires_in": oauth_token.expires_in
    }
    print(json.dumps(token_data))

except Exception as e:
    print(f"Python 错误：获取 access token 失败。详情: {e}", file=sys.stderr)
    sys.exit(1)
