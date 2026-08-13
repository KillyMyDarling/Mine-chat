from flask import Flask, render_template, request, jsonify, session
from flask_socketio import SocketIO, emit
from werkzeug.security import generate_password_hash, check_password_hash
import sqlite3
import os

# ==========================================
# CONFIGURAÇÃO
# ==========================================

app = Flask(__name__)

app.config["SECRET_KEY"] = "mini-discord-secret"

socketio = SocketIO(
    app,
    cors_allowed_origins="*"
)


# ==========================================
# BANCO DE DADOS
# ==========================================

def conectar_banco():

    banco = sqlite3.connect("database.db")

    banco.row_factory = sqlite3.Row

    return banco


def criar_banco():

    banco = conectar_banco()

    cursor = banco.cursor()


    # ======================================
    # USUÁRIOS
    # ======================================

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (

            id INTEGER PRIMARY KEY AUTOINCREMENT,

            username TEXT UNIQUE NOT NULL,

            password TEXT NOT NULL

        )
    """)


    # ======================================
    # AMIZADES
    # ======================================

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS friendships (

            id INTEGER PRIMARY KEY AUTOINCREMENT,

            user_id INTEGER NOT NULL,

            friend_id INTEGER NOT NULL,

            UNIQUE(user_id, friend_id)

        )
    """)


    banco.commit()

    banco.close()


criar_banco()


# ==========================================
# PÁGINA
# ==========================================

@app.route("/")
def home():

    return render_template("index.html")


# ==========================================
# CADASTRO
# ==========================================

@app.route("/api/register", methods=["POST"])
def register():

    data = request.get_json()

    username = data.get("username", "").strip()

    password = data.get("password", "")


    # Verifica usuário

    if not username:

        return jsonify({
            "erro": "Digite um nome de usuário."
        }), 400


    # Verifica senha

    if len(password) < 4:

        return jsonify({
            "erro": "A senha precisa ter pelo menos 4 caracteres."
        }), 400


    # Cria hash da senha

    password_hash = generate_password_hash(password)


    banco = conectar_banco()

    cursor = banco.cursor()


    try:

        cursor.execute(
            """
            INSERT INTO users
            (username, password)

            VALUES (?, ?)
            """,

            (
                username,
                password_hash
            )
        )


        banco.commit()

        user_id = cursor.lastrowid


    except sqlite3.IntegrityError:

        banco.close()

        return jsonify({
            "erro": "Esse nome de usuário já existe."
        }), 400


    banco.close()


    # Faz login automaticamente

    session["user_id"] = user_id

    session["username"] = username


    return jsonify({

        "sucesso": True,

        "user": {

            "id": user_id,

            "username": username

        }

    })


# ==========================================
# LOGIN
# ==========================================

@app.route("/api/login", methods=["POST"])
def login():

    data = request.get_json()

    username = data.get("username", "").strip()

    password = data.get("password", "")


    banco = conectar_banco()

    cursor = banco.cursor()


    cursor.execute(
        """
        SELECT id, username, password

        FROM users

        WHERE username = ?
        """,

        (username,)
    )


    user = cursor.fetchone()

    banco.close()


    if not user:

        return jsonify({
            "erro": "Usuário ou senha incorretos."
        }), 401


    # Confere senha

    if not check_password_hash(
        user["password"],
        password
    ):

        return jsonify({
            "erro": "Usuário ou senha incorretos."
        }), 401


    # Cria sessão

    session["user_id"] = user["id"]

    session["username"] = user["username"]


    return jsonify({

        "sucesso": True,

        "user": {

            "id": user["id"],

            "username": user["username"]

        }

    })


# ==========================================
# USUÁRIO LOGADO
# ==========================================

@app.route("/api/me", methods=["GET"])
def me():

    if "user_id" not in session:

        return jsonify({
            "logged": False
        })


    return jsonify({

        "logged": True,

        "user": {

            "id": session["user_id"],

            "username": session["username"]

        }

    })


# ==========================================
# LOGOUT
# ==========================================

@app.route("/api/logout", methods=["POST"])
def logout():

    session.clear()

    return jsonify({
        "sucesso": True
    })


# ==========================================
# ADICIONAR AMIGO
# ==========================================

@app.route("/api/friends", methods=["POST"])
def adicionar_amigo():

    if "user_id" not in session:

        return jsonify({
            "erro": "Você precisa estar logado."
        }), 401


    data = request.get_json()

    friend_id = data.get("friend_id")

    user_id = session["user_id"]


    if not friend_id:

        return jsonify({
            "erro": "ID inválido."
        }), 400


    if int(friend_id) == user_id:

        return jsonify({
            "erro": "Você não pode adicionar você mesmo."
        }), 400


    banco = conectar_banco()

    cursor = banco.cursor()


    # Procura amigo

    cursor.execute(
        """
        SELECT id, username

        FROM users

        WHERE id = ?
        """,

        (friend_id,)
    )


    amigo = cursor.fetchone()


    if not amigo:

        banco.close()

        return jsonify({
            "erro": "Usuário não encontrado."
        }), 404


    # Verifica amizade

    cursor.execute(
        """
        SELECT id

        FROM friendships

        WHERE user_id = ?

        AND friend_id = ?
        """,

        (
            user_id,
            friend_id
        )
    )


    if cursor.fetchone():

        banco.close()

        return jsonify({
            "erro": "Vocês já são amigos."
        }), 400


    # Adiciona dos dois lados

    cursor.execute(
        """
        INSERT INTO friendships
        (user_id, friend_id)

        VALUES (?, ?)
        """,

        (
            user_id,
            friend_id
        )
    )


    cursor.execute(
        """
        INSERT INTO friendships
        (user_id, friend_id)

        VALUES (?, ?)
        """,

        (
            friend_id,
            user_id
        )
    )

    # ======================================
    # MENSAGENS
    # ======================================

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS messages (

            id INTEGER PRIMARY KEY AUTOINCREMENT,

            sender_id INTEGER NOT NULL,

            receiver_id INTEGER NOT NULL,

            message TEXT NOT NULL,

            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP

        )
    """)

    banco.commit()

    banco.close()


    return jsonify({

        "sucesso": True,

        "amigo": {

            "id": amigo["id"],

            "username": amigo["username"]

        }

    })


# ==========================================
# LISTAR AMIGOS
# ==========================================

@app.route("/api/friends", methods=["GET"])
def listar_amigos():

    if "user_id" not in session:

        return jsonify({
            "erro": "Você precisa estar logado."
        }), 401


    user_id = session["user_id"]


    banco = conectar_banco()

    cursor = banco.cursor()


    cursor.execute(
        """
        SELECT

            users.id,

            users.username

        FROM friendships

        JOIN users

        ON users.id = friendships.friend_id

        WHERE friendships.user_id = ?

        ORDER BY users.username
        """,

        (user_id,)
    )


    amigos = cursor.fetchall()

    banco.close()


    return jsonify([

        {

            "id": amigo["id"],

            "username": amigo["username"]

        }

        for amigo in amigos

    ])


# ==========================================
# CHAT
# ==========================================

@socketio.on("connect")
def usuario_conectou():

    if "user_id" in session:

        user_id = session["user_id"]

        socketio.server.enter_room(
            request.sid,
            f"user_{user_id}"
        )

@socketio.on("private_message")
def receber_mensagem_privada(data):

    if "user_id" not in session:

        return


    sender_id = session["user_id"]

    receiver_id = data.get("receiver_id")

    message = data.get(
        "message",
        ""
    ).strip()


    if not receiver_id or not message:

        return


    try:

        receiver_id = int(receiver_id)

    except (TypeError, ValueError):

        return


    if receiver_id == sender_id:

        return


    banco = conectar_banco()

    cursor = banco.cursor()


    # ======================================
    # VERIFICAR SE SÃO AMIGOS
    # ======================================

    cursor.execute(
        """
        SELECT id

        FROM friendships

        WHERE user_id = ?

        AND friend_id = ?
        """,

        (
            sender_id,
            receiver_id
        )
    )


    amizade = cursor.fetchone()


    if not amizade:

        banco.close()

        return


    # ======================================
    # SALVAR MENSAGEM
    # ======================================

    cursor.execute(
        """
        INSERT INTO messages
        (
            sender_id,
            receiver_id,
            message
        )

        VALUES (?, ?, ?)
        """,

        (
            sender_id,
            receiver_id,
            message
        )
    )


    message_id = cursor.lastrowid


    banco.commit()

    banco.close()


    # ======================================
    # ENVIAR PARA OS CLIENTES
    # ======================================

    emit(
        "private_message",

        {

            "id": message_id,

            "sender_id": sender_id,

            "receiver_id": receiver_id,

            "username":
                session["username"],

            "message": message

        },

        room=f"user_{receiver_id}"
    )


    emit(
        "private_message",

        {

            "id": message_id,

            "sender_id": sender_id,

            "receiver_id": receiver_id,

            "username":
                session["username"],

            "message": message

        },

        room=f"user_{sender_id}"
    )

# ==========================================
# HISTÓRICO DE CONVERSA
# ==========================================

@app.route("/api/messages/<int:friend_id>", methods=["GET"])
def buscar_mensagens(friend_id):

    if "user_id" not in session:

        return jsonify({
            "erro": "Você precisa estar logado."
        }), 401


    user_id = session["user_id"]


    banco = conectar_banco()

    cursor = banco.cursor()


    cursor.execute(
        """
        SELECT

            messages.id,

            messages.sender_id,

            messages.receiver_id,

            messages.message,

            messages.created_at,

            users.username

        FROM messages

        JOIN users

        ON users.id = messages.sender_id

        WHERE

            (
                messages.sender_id = ?

                AND

                messages.receiver_id = ?

            )

            OR

            (
                messages.sender_id = ?

                AND

                messages.receiver_id = ?

            )

        ORDER BY messages.id ASC
        """,

        (
            user_id,
            friend_id,
            friend_id,
            user_id
        )
    )


    mensagens = cursor.fetchall()

    banco.close()


    return jsonify([

        {

            "id": mensagem["id"],

            "sender_id":
                mensagem["sender_id"],

            "receiver_id":
                mensagem["receiver_id"],

            "username":
                mensagem["username"],

            "message":
                mensagem["message"],

            "created_at":
                mensagem["created_at"]

        }

        for mensagem in mensagens

    ])

# ==========================================
# SERVIDOR
# ==========================================

if __name__ == "__main__":
    socketio.run(
        app,
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 5000))
    )

    socketio.run(

        app,

        host="127.0.0.1",

        port=5000,

        debug=True

    )