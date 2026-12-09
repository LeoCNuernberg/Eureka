
CREATE DATABASE usuario;

USE usuario;

CREATE TABLE usuarios (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nome VARCHAR(30) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    senha VARCHAR(100) NOT NULL,
    genero VARCHAR(30),
    data_nascimento DATE,
    estado VARCHAR(2),
    cidade VARCHAR(100)
);

CREATE TABLE formas_conhecimento (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nome VARCHAR(50) NOT NULL
);

CREATE TABLE usuario_conhecimento (
    usuario_id INT,
    conhecimento_id INT,

    PRIMARY KEY (usuario_id, conhecimento_id),

    FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
    FOREIGN KEY (conhecimento_id) REFERENCES formas_conhecimento(id)
);

CREATE TABLE IF NOT EXISTS perguntas (
    id INT PRIMARY KEY AUTO_INCREMENT,
    usuario_id INT NOT NULL,
    materia VARCHAR(50) NOT NULL,
    titulo VARCHAR(120) NOT NULL,
    descricao TEXT NOT NULL,
    data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
);

INSERT INTO formas_conhecimento (nome) VALUES ('Por um amigo'),('Por um parente'),('Na escola/faculdade'),('No trabalho');

INSERT INTO usuarios (nome, email, senha, genero, data_nascimento, estado, cidade) VALUES ('Ana Luísa', 'ana.laurindo3@email.co', '1234', 'feminino', '2008-10-19', 'sc', 'criciuma');

SELECT * FROM usuarios;

SELECT * FROM perguntas;