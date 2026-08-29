let agendamentos = [];
let dataAtual = new Date();
let dataSelecionada = null;
let idEditando = null;


// ======================================================
// ELEMENTOS
// ======================================================

const calendario = document.getElementById("diasCalendario");
const mesAtual = document.getElementById("mesAtual");
const listaHorarios = document.getElementById("listaHorarios");
const modal = document.getElementById("modal");
const formulario = document.getElementById("formAgendamento");


// ======================================================
// CARREGAR AGENDAMENTOS
// ======================================================

async function carregarAgendamentos() {

    try {

        const resposta = await fetch("/agendamentos");
        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error(dados.erro);
        }

        agendamentos = dados;

        criarCalendario();

        if (dataSelecionada) {
            mostrarAgenda(dataSelecionada);
        }

    } catch (erro) {

        console.error("Erro:", erro);

    }
}


// ======================================================
// CALENDÁRIO
// ======================================================

function criarCalendario() {

    calendario.innerHTML = "";

    const ano = dataAtual.getFullYear();
    const mes = dataAtual.getMonth();

    const primeiroDia =
        new Date(ano, mes, 1).getDay();

    const ultimoDia =
        new Date(ano, mes + 1, 0).getDate();


    const nomeMes =
        dataAtual.toLocaleDateString("pt-BR", {
            month: "long",
            year: "numeric"
        });


    mesAtual.textContent =
        nomeMes.charAt(0).toUpperCase() +
        nomeMes.slice(1);


    for (let i = 0; i < primeiroDia; i++) {

        const vazio =
            document.createElement("div");

        vazio.className = "dia vazio";

        calendario.appendChild(vazio);
    }


    for (let dia = 1; dia <= ultimoDia; dia++) {

        const elemento =
            document.createElement("div");

        elemento.className = "dia";


        const numero =
            document.createElement("div");

        numero.className = "dia-numero";

        numero.textContent = dia;

        elemento.appendChild(numero);


        const data =
            `${ano}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;


        const possuiAgendamento =
            agendamentos.some(agendamento =>
                agendamento.data_agendamento === data &&
                agendamento.status !== "Cancelado"
            );


        if (possuiAgendamento) {

            const indicador =
                document.createElement("div");

            indicador.className = "indicador";

            elemento.appendChild(indicador);
        }


        const hoje = new Date();


        if (
            dia === hoje.getDate() &&
            mes === hoje.getMonth() &&
            ano === hoje.getFullYear()
        ) {

            elemento.classList.add("hoje");

        }


        if (dataSelecionada === data) {

            elemento.classList.add("selecionado");

        }


        elemento.addEventListener("click", () => {

            selecionarDia(data, elemento);

        });


        calendario.appendChild(elemento);

    }

}


// ======================================================
// SELECIONAR DIA
// ======================================================

function selecionarDia(data, elemento) {

    dataSelecionada = data;


    document.querySelectorAll(".dia")
        .forEach(dia => {

            dia.classList.remove("selecionado");

        });


    elemento.classList.add("selecionado");


    mostrarAgenda(data);

}


// ======================================================
// MOSTRAR AGENDA
// ======================================================

function mostrarAgenda(data) {

    listaHorarios.innerHTML = "";


    const partes = data.split("-");


    document.getElementById("dataSelecionada")
        .textContent =
        `${partes[2]}/${partes[1]}/${partes[0]}`;


    const agendamentosDoDia =
        agendamentos
            .filter(a =>
                a.data_agendamento === data
            )
            .sort((a, b) =>
                a.horario.localeCompare(b.horario)
            );


    const ativos =
        agendamentosDoDia.filter(
            a => a.status !== "Cancelado"
        );


    document.getElementById("contadorDia")
        .textContent =
        `${ativos.length} atendimento${ativos.length !== 1 ? "s" : ""}`;


    // HORÁRIOS DE 08:00 ATÉ 20:00

    const horarios = [];

    for (let hora = 8; hora <= 20; hora++) {

        horarios.push(
            `${String(hora).padStart(2, "0")}:00`
        );

    }


    // Adicionar também horários existentes
    // que não estejam na lista

    agendamentosDoDia.forEach(agendamento => {

        const horario =
            agendamento.horario.substring(0, 5);

        if (!horarios.includes(horario)) {

            horarios.push(horario);

        }

    });


    horarios.sort();


    horarios.forEach(hora => {

        const linha =
            document.createElement("div");

        linha.className = "horario";


        const horaElemento =
            document.createElement("div");

        horaElemento.className = "hora";

        horaElemento.textContent = hora;


        linha.appendChild(horaElemento);


        const agendamento =
            ativos.find(a =>
                a.horario.substring(0, 5) === hora
            );


        if (agendamento) {

            const atendimento =
                document.createElement("div");


            let classeStatus =
                agendamento.status
                    .toLowerCase()
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "")
                    .replace(/\s+/g, "-");


            atendimento.className =
                `atendimento status-${classeStatus}`;


            atendimento.innerHTML = `

                <div class="info-atendimento">

                    <h3>👤 ${agendamento.cliente}</h3>

                    <p>📞 ${agendamento.telefone}</p>

                    <p>🛠️ ${agendamento.servico}</p>

                    <span class="status">
                        ${agendamento.status}
                    </span>

                </div>

                <div class="acoes">

                    <button
                        class="btn-editar"
                        title="Editar"
                        onclick="editarAgendamento(${agendamento.id})"
                    >
                        ✏️
                    </button>

                    <button
                        class="btn-excluir"
                        title="Excluir"
                        onclick="excluirAgendamento(${agendamento.id})"
                    >
                        🗑️
                    </button>

                </div>
            `;


            linha.appendChild(atendimento);


        } else {

            const disponivel =
                document.createElement("div");

            disponivel.className = "disponivel";

            disponivel.textContent =
                "+ Horário disponível";


            disponivel.addEventListener(
                "click",
                () => abrirModal(data, hora)
            );


            linha.appendChild(disponivel);

        }


        listaHorarios.appendChild(linha);

    });

}


// ======================================================
// ABRIR MODAL
// ======================================================

function abrirModal(
    data = dataSelecionada,
    hora = ""
) {

    idEditando = null;


    document.querySelector("#modal h2")
        .textContent =
        "📅 Novo agendamento";


    document.querySelector(".btn-salvar")
        .textContent =
        "Salvar agendamento";


    formulario.reset();


    document.getElementById("data_agendamento")
        .value = data;


    document.getElementById("horario")
        .value = hora;


    const partes = data.split("-");


    document.getElementById("dataModal")
        .textContent =
        `Agendamento para ${partes[2]}/${partes[1]}/${partes[0]}`;


    modal.classList.add("ativo");

}


// ======================================================
// EDITAR AGENDAMENTO
// ======================================================

function editarAgendamento(id) {

    const agendamento =
        agendamentos.find(a => a.id === id);


    if (!agendamento) {

        alert("Agendamento não encontrado.");

        return;

    }


    idEditando = id;


    document.querySelector("#modal h2")
        .textContent =
        "✏️ Editar agendamento";


    document.querySelector(".btn-salvar")
        .textContent =
        "Salvar alteração";


    document.getElementById("cliente")
        .value = agendamento.cliente;


    document.getElementById("telefone")
        .value = agendamento.telefone;


    document.getElementById("servico")
        .value = agendamento.servico;


    document.getElementById("data_agendamento")
        .value = agendamento.data_agendamento;


    document.getElementById("horario")
        .value =
        agendamento.horario.substring(0, 5);


    document.getElementById("status")
        .value = agendamento.status;


    const partes =
        agendamento.data_agendamento.split("-");


    document.getElementById("dataModal")
        .textContent =
        `Agendamento para ${partes[2]}/${partes[1]}/${partes[0]}`;


    modal.classList.add("ativo");

}


// ======================================================
// EXCLUIR AGENDAMENTO
// ======================================================

async function excluirAgendamento(id) {

    const agendamento =
        agendamentos.find(a => a.id === id);


    if (!agendamento) {

        alert("Agendamento não encontrado.");

        return;

    }


    const confirmar =
        confirm(
            `Excluir o agendamento de ${agendamento.cliente}?`
        );


    if (!confirmar) {

        return;

    }


    try {

        const resposta =
            await fetch(
                `/agendamentos/${id}`,
                {
                    method: "DELETE"
                }
            );


        const resultado =
            await resposta.json();


        if (!resposta.ok) {

            throw new Error(
                resultado.erro ||
                "Não foi possível excluir."
            );

        }


        alert("Agendamento excluído com sucesso! 🗑️");


        await carregarAgendamentos();


        if (dataSelecionada) {

            mostrarAgenda(dataSelecionada);

        }


    } catch (erro) {

        alert(erro.message);

    }

}


// ======================================================
// FECHAR MODAL
// ======================================================

document
    .getElementById("fecharModal")
    .addEventListener("click", () => {

        modal.classList.remove("ativo");

        formulario.reset();

        idEditando = null;

    });


modal.addEventListener("click", event => {

    if (event.target === modal) {

        modal.classList.remove("ativo");

        formulario.reset();

        idEditando = null;

    }

});


// ======================================================
// NOVO AGENDAMENTO
// ======================================================

document
    .getElementById("btnNovoAgendamento")
    .addEventListener("click", () => {

        if (!dataSelecionada) {

            alert(
                "Primeiro selecione um dia no calendário."
            );

            return;

        }


        abrirModal();

    });


// ======================================================
// SALVAR / EDITAR
// ======================================================

formulario.addEventListener(
    "submit",
    async event => {

        event.preventDefault();


        const dados = {

            cliente:
                document.getElementById("cliente")
                    .value.trim(),

            telefone:
                document.getElementById("telefone")
                    .value.trim(),

            servico:
                document.getElementById("servico")
                    .value.trim(),

            data_agendamento:
                document.getElementById("data_agendamento")
                    .value,

            horario:
                document.getElementById("horario")
                    .value,

            status:
                document.getElementById("status")
                    .value

        };


        try {

            let resposta;


            if (idEditando) {

                resposta =
                    await fetch(
                        `/agendamentos/${idEditando}`,
                        {
                            method: "PUT",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            body:
                                JSON.stringify(dados)
                        }
                    );

            } else {

                resposta =
                    await fetch(
                        "/agendamentos",
                        {
                            method: "POST",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            body:
                                JSON.stringify(dados)
                        }
                    );

            }


            const resultado =
                await resposta.json();


            if (resposta.status === 409) {

                alert(
                    "⚠️ Este horário já está ocupado!"
                );

                return;

            }


            if (!resposta.ok) {

                throw new Error(
                    resultado.erro ||
                    "Não foi possível salvar."
                );

            }


            alert(
                idEditando
                    ? "Agendamento atualizado! ✏️"
                    : "Agendamento criado! 📅"
            );


            formulario.reset();

            modal.classList.remove("ativo");

            idEditando = null;


            await carregarAgendamentos();


            if (dataSelecionada) {

                mostrarAgenda(dataSelecionada);

            }

        } catch (erro) {

            console.error(erro);

            alert(erro.message);

        }

    }
);


// ======================================================
// TROCAR MÊS
// ======================================================

document
    .getElementById("mesAnterior")
    .addEventListener("click", () => {

        dataAtual.setMonth(
            dataAtual.getMonth() - 1
        );

        criarCalendario();

    });


document
    .getElementById("proximoMes")
    .addEventListener("click", () => {

        dataAtual.setMonth(
            dataAtual.getMonth() + 1
        );

        criarCalendario();

    });


// ======================================================
// INICIAR SISTEMA
// ======================================================

carregarAgendamentos();