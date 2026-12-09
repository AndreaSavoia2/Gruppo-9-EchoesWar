#!/usr/bin/env bash
set -euo pipefail
umask 077

backend_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
env_file="$backend_dir/.env"
example_file="$backend_dir/.env.example"
garage_file="$backend_dir/garage/garage.toml"
garage_example_file="$backend_dir/garage/garage.toml.example"

if ! command -v openssl >/dev/null 2>&1; then
    printf 'OpenSSL is required to generate credentials.\n' >&2
    exit 1
fi

if [[ ! -f $env_file ]]; then
    cp -- "$example_file" "$env_file"
else
    printf '.env already exists. Existing values will be preserved.\n'
fi

mapfile -t env_lines < "$env_file"
for i in "${!env_lines[@]}"; do
    env_lines[i]=${env_lines[i]%$'\r'}
done

get_env_value() {
    local key=$1 line value
    for line in "${env_lines[@]}"; do
        if [[ $line == "$key="* ]]; then
            value=${line#*=}
            value="${value#"${value%%[![:space:]]*}"}"
            value="${value%"${value##*[![:space:]]}"}"
            printf '%s' "$value"
            return
        fi
    done
}

set_env_value() {
    local key=$1 value=$2 found=false i
    for i in "${!env_lines[@]}"; do
        if [[ ${env_lines[i]} == "$key="* ]]; then
            env_lines[i]="$key=$value"
            found=true
        fi
    done
    if [[ $found == false ]]; then
        env_lines+=("$key=$value")
    fi
}

needs_generation() {
    local value=$1
    [[ -z ${value//[[:space:]]/} || $value == generated-by-setup-script ||
       $value == change-this-* || $value == sostituisci-* ||
       $value == SOSTITUISCI_* ]]
}

ensure_generated_secret() {
    local key=$1 format=$2 value
    value=$(get_env_value "$key")
    if needs_generation "$value"; then
        if [[ $format == hex ]]; then
            value=$(openssl rand -hex 32)
        else
            value=$(openssl rand -base64 32 | tr -d '\r\n')
        fi
        set_env_value "$key" "$value"
    fi
}

ensure_generated_secret POSTGRES_PASSWORD base64
ensure_generated_secret JWT_KEY_STORE_PASSWORD base64
ensure_generated_secret GARAGE_DEFAULT_SECRET_KEY base64
ensure_generated_secret GARAGE_RPC_SECRET hex
ensure_generated_secret GARAGE_ADMIN_TOKEN base64
ensure_generated_secret GARAGE_METRICS_TOKEN base64

access_key=$(get_env_value GARAGE_DEFAULT_ACCESS_KEY)
if [[ -z ${access_key//[[:space:]]/} || $access_key == generated-by-setup-script ]]; then
    set_env_value GARAGE_DEFAULT_ACCESS_KEY "GK$(openssl rand -hex 16)"
fi

set_env_value STORAGE_S3_ACCESS_KEY "$(get_env_value GARAGE_DEFAULT_ACCESS_KEY)"
set_env_value STORAGE_S3_SECRET_KEY "$(get_env_value GARAGE_DEFAULT_SECRET_KEY)"
set_env_value GARAGE_DEFAULT_BUCKET echoeswar-images
set_env_value STORAGE_S3_BUCKET echoeswar-images
set_env_value STORAGE_S3_REGION garage
set_env_value STORAGE_PUBLIC_BASE_URL http://echoeswar-images.web.garage.localhost:3902
set_env_value CORS_ALLOWED_ORIGINS http://localhost:5173,http://localhost:3000,http://localhost:5500

printf '%s\n' "${env_lines[@]}" > "$env_file"

if [[ ! -f $garage_file ]]; then
    cp -- "$garage_example_file" "$garage_file"
fi
garage_config=$(< "$garage_file")
garage_config=${garage_config//GARAGE_RPC_SECRET_PLACEHOLDER/$(get_env_value GARAGE_RPC_SECRET)}
garage_config=${garage_config//GARAGE_ADMIN_TOKEN_PLACEHOLDER/$(get_env_value GARAGE_ADMIN_TOKEN)}
garage_config=${garage_config//GARAGE_METRICS_TOKEN_PLACEHOLDER/$(get_env_value GARAGE_METRICS_TOKEN)}
printf '%s\n' "$garage_config" > "$garage_file"

printf '.env and Garage credentials are ready. Start the stack with: docker compose up --build\n'
