"""Gera scripts/admin.sql para criar (ou trocar a senha de) um admin do site da AMPA.

Uso:
    python scripts/criar_admin.py
Depois:
    npm run admin:local     (testes no computador)
    npm run admin:remote    (site no ar)

O arquivo admin.sql contém só o hash da senha (nunca a senha). Pode apagar depois de usar.
"""
import argparse
import getpass
import hashlib
import os
import re
from pathlib import Path

ITERACOES = 100_000  # limite máximo aceito pelo PBKDF2 do Cloudflare Workers


def gerar_hash(senha: str) -> str:
    salt = os.urandom(16)
    h = hashlib.pbkdf2_hmac("sha256", senha.encode("utf-8"), salt, ITERACOES, dklen=32)
    return f"pbkdf2${ITERACOES}${salt.hex()}${h.hex()}"


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--email")
    p.add_argument("--senha", help="evite: prefira digitar quando for pedido")
    a = p.parse_args()

    email = (a.email or input("E-mail do admin: ")).strip().lower()
    if not re.fullmatch(r"[^\s@']+@[^\s@']+\.[^\s@']+", email):
        raise SystemExit("E-mail inválido.")
    senha = a.senha or getpass.getpass("Senha (mín. 8 caracteres): ")
    if len(senha) < 8:
        raise SystemExit("A senha precisa ter pelo menos 8 caracteres.")
    if not a.senha and getpass.getpass("Repita a senha: ") != senha:
        raise SystemExit("As senhas não conferem.")

    sql = (
        "INSERT INTO admins (email, senha_hash) VALUES "
        f"('{email}', '{gerar_hash(senha)}') "
        "ON CONFLICT(email) DO UPDATE SET senha_hash = excluded.senha_hash;\n"
    )
    destino = Path(__file__).with_name("admin.sql")
    destino.write_text(sql, encoding="utf-8")
    print(f"Pronto: {destino}")
    print("Agora rode:  npm run admin:local   (ou admin:remote para o site no ar)")


if __name__ == "__main__":
    main()
