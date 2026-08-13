// ==========================================
// SOCKET.IO
// ==========================================

const socket = io();


// ==========================================
// TELAS
// ==========================================

const authScreen =
    document.getElementById("authScreen");

const appScreen =
    document.getElementById("appScreen");

const loginForm =
    document.getElementById("loginForm");

const registerForm =
    document.getElementById("registerForm");

const authTitle =
    document.getElementById("authTitle");


// ==========================================
// LOGIN
// ==========================================

const loginUsername =
    document.getElementById("loginUsername");

const loginPassword =
    document.getElementById("loginPassword");

const loginButton =
    document.getElementById("loginButton");

const loginError =
    document.getElementById("loginError");


// ==========================================
// CADASTRO
// ==========================================

const registerUsername =
    document.getElementById("registerUsername");

const registerPassword =
    document.getElementById("registerPassword");

const registerPasswordConfirm =
    document.getElementById("registerPasswordConfirm");

const registerButton =
    document.getElementById("registerButton");

const registerError =
    document.getElementById("registerError");


// ==========================================
// TROCAR LOGIN / CADASTRO
// ==========================================

const showRegister =
    document.getElementById("showRegister");

const showLogin =
    document.getElementById("showLogin");


// ==========================================
// USUÁRIO
// ==========================================

const myUsername =
    document.getElementById("myUsername");

const myId =
    document.getElementById("myId");

const myAvatar =
    document.getElementById("myAvatar");


// ==========================================
// AMIGOS
// ==========================================

const friendsList =
    document.getElementById("friendsList");

const addFriendButton =
    document.getElementById("addFriendButton");

const friendModal =
    document.getElementById("friendModal");

const closeFriendModal =
    document.getElementById("closeFriendModal");

const confirmAddFriend =
    document.getElementById("confirmAddFriend");

const friendIdInput =
    document.getElementById("friendIdInput");

const friendError =
    document.getElementById("friendError");


// ==========================================
// CHAT
// ==========================================

const messages =
    document.getElementById("messages");

const messageForm =
    document.getElementById("messageForm");

const messageInput =
    document.getElementById("messageInput");

const chatTitle =
    document.querySelector(".chat-header strong");

const chatSubtitle =
    document.querySelector(".chat-header span");


// ==========================================
// LOGOUT
// ==========================================

const logoutButton =
    document.getElementById("logoutButton");


// ==========================================
// ESTADO
// ==========================================

let currentUser = null;

let selectedFriend = null;


// ==========================================
// LOGIN / CADASTRO
// ==========================================

function mostrarLogin() {

    authScreen.classList.remove("hidden");

    appScreen.classList.add("hidden");

    loginForm.classList.remove("hidden");

    registerForm.classList.add("hidden");

    authTitle.textContent =
        "Entre na sua conta";
}


function mostrarCadastro() {

    loginForm.classList.add("hidden");

    registerForm.classList.remove("hidden");

    authTitle.textContent =
        "Crie sua conta";
}


function mostrarApp() {

    authScreen.classList.add("hidden");

    appScreen.classList.remove("hidden");
}


showRegister.addEventListener(
    "click",
    function() {

        loginError.textContent = "";

        mostrarCadastro();

    }
);


showLogin.addEventListener(
    "click",
    function() {

        registerError.textContent = "";

        mostrarLogin();

    }
);


// ==========================================
// CADASTRO
// ==========================================

registerButton.addEventListener(
    "click",
    async function() {

        registerError.textContent = "";

        const username =
            registerUsername.value.trim();

        const password =
            registerPassword.value;

        const confirmPassword =
            registerPasswordConfirm.value;


        if (!username) {

            registerError.textContent =
                "Digite um nome de usuário.";

            return;
        }


        if (!password) {

            registerError.textContent =
                "Digite uma senha.";

            return;
        }


        if (password.length < 4) {

            registerError.textContent =
                "A senha precisa ter pelo menos 4 caracteres.";

            return;
        }


        if (password !== confirmPassword) {

            registerError.textContent =
                "As senhas não são iguais.";

            return;
        }


        try {

            const response =
                await fetch(
                    "/api/register",
                    {

                        method: "POST",

                        headers: {
                            "Content-Type":
                                "application/json"
                        },

                        body: JSON.stringify({

                            username: username,

                            password: password

                        })

                    }
                );


            const data =
                await response.json();


            if (!response.ok) {

                throw new Error(
                    data.erro ||
                    "Erro ao criar conta."
                );
            }


            currentUser =
                data.user;


            atualizarUsuario();

            mostrarApp();

            carregarAmigos();


        } catch (error) {

            registerError.textContent =
                error.message;
        }

    }
);


// ==========================================
// LOGIN
// ==========================================

loginButton.addEventListener(
    "click",
    async function() {

        loginError.textContent = "";

        const username =
            loginUsername.value.trim();

        const password =
            loginPassword.value;


        if (!username || !password) {

            loginError.textContent =
                "Digite usuário e senha.";

            return;
        }


        try {

            const response =
                await fetch(
                    "/api/login",
                    {

                        method: "POST",

                        headers: {
                            "Content-Type":
                                "application/json"
                        },

                        body: JSON.stringify({

                            username: username,

                            password: password

                        })

                    }
                );


            const data =
                await response.json();


            if (!response.ok) {

                throw new Error(
                    data.erro ||
                    "Erro ao entrar."
                );
            }


            currentUser =
                data.user;


            atualizarUsuario();

            mostrarApp();

            carregarAmigos();


        } catch (error) {

            loginError.textContent =
                error.message;
        }

    }
);


// ==========================================
// VERIFICAR SESSÃO
// ==========================================

async function verificarSessao() {

    try {

        const response =
            await fetch("/api/me");


        const data =
            await response.json();


        if (data.logged) {

            currentUser =
                data.user;


            atualizarUsuario();

            mostrarApp();

            carregarAmigos();

        } else {

            mostrarLogin();
        }


    } catch (error) {

        console.error(
            "Erro na sessão:",
            error
        );

        mostrarLogin();
    }
}


// ==========================================
// ATUALIZAR USUÁRIO
// ==========================================

function atualizarUsuario() {

    if (!currentUser) {
        return;
    }


    myUsername.textContent =
        currentUser.username;


    myId.textContent =
        "ID: " + currentUser.id;


    myAvatar.textContent =
        currentUser.username
            .charAt(0)
            .toUpperCase();
}


// ==========================================
// MODAL DE AMIGO
// ==========================================

addFriendButton.addEventListener(
    "click",
    function() {

        friendModal.classList.remove(
            "hidden"
        );

        friendIdInput.value = "";

        friendError.textContent = "";

        friendIdInput.focus();
    }
);


closeFriendModal.addEventListener(
    "click",
    function() {

        friendModal.classList.add(
            "hidden"
        );
    }
);


friendModal.addEventListener(
    "click",
    function(event) {

        if (
            event.target === friendModal
        ) {

            friendModal.classList.add(
                "hidden"
            );
        }
    }
);


// ==========================================
// ADICIONAR AMIGO
// ==========================================

confirmAddFriend.addEventListener(
    "click",
    async function() {

        friendError.textContent = "";


        const friendId =
            Number(friendIdInput.value);


        if (!friendId) {

            friendError.textContent =
                "Digite um ID válido.";

            return;
        }


        if (
            currentUser &&
            friendId === currentUser.id
        ) {

            friendError.textContent =
                "Você não pode adicionar você mesmo.";

            return;
        }


        try {

            const response =
                await fetch(
                    "/api/friends",
                    {

                        method: "POST",

                        headers: {
                            "Content-Type":
                                "application/json"
                        },

                        body: JSON.stringify({

                            friend_id: friendId

                        })

                    }
                );


            const data =
                await response.json();


            if (!response.ok) {

                throw new Error(
                    data.erro ||
                    "Erro ao adicionar amigo."
                );
            }


            friendModal.classList.add(
                "hidden"
            );


            carregarAmigos();


        } catch (error) {

            friendError.textContent =
                error.message;
        }
    }
);


// ==========================================
// CARREGAR AMIGOS
// ==========================================

async function carregarAmigos() {

    if (!currentUser) {
        return;
    }


    try {

        const response =
            await fetch(
                "/api/friends"
            );


        const data =
            await response.json();


        if (!response.ok) {

            console.error(data.erro);

            return;
        }


        mostrarAmigos(data);


    } catch (error) {

        console.error(
            "Erro ao carregar amigos:",
            error
        );
    }
}


// ==========================================
// MOSTRAR AMIGOS
// ==========================================

function mostrarAmigos(amigos) {

    friendsList.innerHTML = "";


    if (amigos.length === 0) {

        friendsList.innerHTML = `

            <p class="no-friends">

                Nenhum amigo ainda.

                <br><br>

                Clique no botão + para adicionar.

            </p>

        `;

        return;
    }


    amigos.forEach(
        function(amigo) {

            const friend =
                document.createElement("div");


            friend.className =
                "friend";


            const avatar =
                document.createElement("div");


            avatar.className =
                "avatar";


            avatar.textContent =
                amigo.username
                    .charAt(0)
                    .toUpperCase();


            const name =
                document.createElement("span");


            name.className =
                "friend-name";


            name.textContent =
                amigo.username;


            const online =
                document.createElement("span");


            online.className =
                "online-dot";


            friend.appendChild(avatar);

            friend.appendChild(name);

            friend.appendChild(online);


            // Clicar no amigo

            friend.addEventListener(
                "click",
                function() {

                    abrirConversa(amigo);

                }
            );


            friendsList.appendChild(friend);

        }
    );
}


// ==========================================
// ABRIR CONVERSA
// ==========================================

async function abrirConversa(amigo) {

    selectedFriend = amigo;


    chatTitle.textContent =
        "@" + amigo.username;


    chatSubtitle.textContent =
        "Conversa privada";


    messages.innerHTML = "";


    try {

        const response =
            await fetch(
                `/api/messages/${amigo.id}`
            );


        const data =
            await response.json();


        if (!response.ok) {

            console.error(data.erro);

            return;
        }


        if (data.length === 0) {

            messages.innerHTML = `

                <div class="welcome">

                    <h2>
                        Converse com ${amigo.username}
                    </h2>

                    <p>
                        Essa é uma conversa privada.
                    </p>

                </div>

            `;

            return;
        }


        data.forEach(
            function(mensagem) {

                mostrarMensagem(mensagem);

            }
        );


        messages.scrollTop =
            messages.scrollHeight;


    } catch (error) {

        console.error(
            "Erro ao carregar conversa:",
            error
        );
    }
}


// ==========================================
// MOSTRAR MENSAGEM
// ==========================================

function mostrarMensagem(data) {

    const welcome =
        document.querySelector(".welcome");


    if (welcome) {
        welcome.remove();
    }


    const messageElement =
        document.createElement("div");


    messageElement.className =
        "message";


    const avatar =
        document.createElement("div");


    avatar.className =
        "avatar";


    avatar.textContent =
        data.username
            .charAt(0)
            .toUpperCase();


    const content =
        document.createElement("div");


    content.className =
        "message-content";


    const username =
        document.createElement("div");


    username.className =
        "message-user";


    username.textContent =
        data.username;


    const text =
        document.createElement("div");


    text.className =
        "message-text";


    text.textContent =
        data.message;


    content.appendChild(username);

    content.appendChild(text);


    messageElement.appendChild(avatar);

    messageElement.appendChild(content);


    messages.appendChild(messageElement);


    messages.scrollTop =
        messages.scrollHeight;
}


// ==========================================
// ENVIAR MENSAGEM PRIVADA
// ==========================================

messageForm.addEventListener(
    "submit",
    function(event) {

        event.preventDefault();


        if (!currentUser) {
            return;
        }


        if (!selectedFriend) {

            alert(
                "Selecione um amigo primeiro."
            );

            return;
        }


        const message =
            messageInput.value.trim();


        if (!message) {
            return;
        }


        socket.emit(
            "private_message",
            {

                receiver_id:
                    selectedFriend.id,

                message:
                    message
            }
        );


        messageInput.value = "";

        messageInput.focus();
    }
);


// ==========================================
// RECEBER MENSAGEM PRIVADA
// ==========================================

socket.on(
    "private_message",
    function(data) {

        if (!currentUser) {
            return;
        }


        if (!selectedFriend) {
            return;
        }


        const pertenceAConversa =

            (
                data.sender_id ===
                currentUser.id

                &&

                data.receiver_id ===
                selectedFriend.id
            )

            ||

            (
                data.sender_id ===
                selectedFriend.id

                &&

                data.receiver_id ===
                currentUser.id
            );


        if (!pertenceAConversa) {
            return;
        }


        mostrarMensagem(data);
    }
);


// ==========================================
// LOGOUT
// ==========================================

logoutButton.addEventListener(
    "click",
    async function() {

        try {

            await fetch(
                "/api/logout",
                {
                    method: "POST"
                }
            );

        } catch (error) {

            console.error(error);
        }


        currentUser = null;

        selectedFriend = null;


        loginUsername.value = "";

        loginPassword.value = "";

        registerUsername.value = "";

        registerPassword.value = "";

        registerPasswordConfirm.value = "";


        mostrarLogin();
    }
);


// ==========================================
// INICIAR
// ==========================================

verificarSessao();