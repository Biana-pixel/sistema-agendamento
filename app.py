from flask import Flask, render_template, request, jsonify
import mysql.connector
import os
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)


# ======================================================
# CONEXÃO COM O BANCO
# ======================================================

def conectar_banco():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST"),
        port=int(os.getenv("DB_PORT", 3306)),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        database="sistema_agendamento"
    )


# ======================================================
# PÁGINA PRINCIPAL
# ======================================================

@app.route("/")
def inicio():
    return render_template("index.html")


# ======================================================
# LISTAR AGENDAMENTOS
# ======================================================

@app.route("/agendamentos", methods=["GET"])
def listar_agendamentos():

    try:

        conexao = conectar_banco()
        cursor = conexao.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                id,
                cliente,
                telefone,
                servico,
                DATE_FORMAT(data_agendamento, '%Y-%m-%d')
                    AS data_agendamento,
                TIME_FORMAT(horario, '%H:%i')
                    AS horario,
                status
            FROM agendamentos
            ORDER BY data_agendamento, horario
        """)

        agendamentos = cursor.fetchall()

        cursor.close()
        conexao.close()

        return jsonify(agendamentos)

    except Exception as erro:

        print("ERRO AO BUSCAR:", erro)

        return jsonify({
            "erro": str(erro)
        }), 500


# ======================================================
# ADICIONAR
# ======================================================

@app.route("/agendamentos", methods=["POST"])
def adicionar_agendamento():

    try:

        dados = request.get_json()

        conexao = conectar_banco()
        cursor = conexao.cursor()


        # Verificar horário ocupado

        cursor.execute("""
            SELECT id
            FROM agendamentos
            WHERE data_agendamento = %s
            AND horario = %s
            AND status != 'Cancelado'
        """, (
            dados["data_agendamento"],
            dados["horario"]
        ))


        if cursor.fetchone():

            cursor.close()
            conexao.close()

            return jsonify({
                "erro": "Este horário já está ocupado."
            }), 409


        # Inserir

        cursor.execute("""
            INSERT INTO agendamentos
            (
                cliente,
                telefone,
                servico,
                data_agendamento,
                horario,
                status
            )
            VALUES (%s, %s, %s, %s, %s, %s)
        """, (
            dados["cliente"],
            dados["telefone"],
            dados["servico"],
            dados["data_agendamento"],
            dados["horario"],
            dados.get("status", "Agendado")
        ))


        conexao.commit()

        cursor.close()
        conexao.close()


        return jsonify({
            "sucesso": True,
            "mensagem": "Agendamento criado com sucesso!"
        })


    except Exception as erro:

        print("ERRO AO ADICIONAR:", erro)

        return jsonify({
            "erro": str(erro)
        }), 500


# ======================================================
# EDITAR
# ======================================================

@app.route("/agendamentos/<int:id>", methods=["PUT"])
def editar_agendamento(id):

    try:

        dados = request.get_json()

        conexao = conectar_banco()
        cursor = conexao.cursor()


        # Verificar conflito

        cursor.execute("""
            SELECT id
            FROM agendamentos
            WHERE data_agendamento = %s
            AND horario = %s
            AND status != 'Cancelado'
            AND id != %s
        """, (
            dados["data_agendamento"],
            dados["horario"],
            id
        ))


        if cursor.fetchone():

            cursor.close()
            conexao.close()

            return jsonify({
                "erro": "Este horário já está ocupado."
            }), 409


        cursor.execute("""
            UPDATE agendamentos
            SET
                cliente = %s,
                telefone = %s,
                servico = %s,
                data_agendamento = %s,
                horario = %s,
                status = %s
            WHERE id = %s
        """, (
            dados["cliente"],
            dados["telefone"],
            dados["servico"],
            dados["data_agendamento"],
            dados["horario"],
            dados["status"],
            id
        ))


        conexao.commit()

        cursor.close()
        conexao.close()


        return jsonify({
            "sucesso": True,
            "mensagem": "Agendamento atualizado!"
        })


    except Exception as erro:

        print("ERRO AO EDITAR:", erro)

        return jsonify({
            "erro": str(erro)
        }), 500


# ======================================================
# EXCLUIR DEFINITIVAMENTE
# ======================================================

@app.route("/agendamentos/<int:id>", methods=["DELETE"])
def excluir_agendamento(id):

    try:

        conexao = conectar_banco()
        cursor = conexao.cursor()


        cursor.execute("""
            DELETE FROM agendamentos
            WHERE id = %s
        """, (id,))


        conexao.commit()


        cursor.close()
        conexao.close()


        return jsonify({
            "sucesso": True,
            "mensagem": "Agendamento excluído!"
        })


    except Exception as erro:

        print("ERRO AO EXCLUIR:", erro)

        return jsonify({
            "erro": str(erro)
        }), 500


# ======================================================
# CANCELAR
# ======================================================

@app.route("/agendamentos/<int:id>/cancelar", methods=["PUT"])
def cancelar_agendamento(id):

    try:

        conexao = conectar_banco()
        cursor = conexao.cursor()


        cursor.execute("""
            UPDATE agendamentos
            SET status = 'Cancelado'
            WHERE id = %s
        """, (id,))


        conexao.commit()


        cursor.close()
        conexao.close()


        return jsonify({
            "sucesso": True,
            "mensagem": "Agendamento cancelado!"
        })


    except Exception as erro:

        print("ERRO AO CANCELAR:", erro)

        return jsonify({
            "erro": str(erro)
        }), 500


# ======================================================
# INICIAR
# ======================================================

if __name__ == "__main__":
    app.run(debug=True)