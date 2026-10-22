-- Execute este arquivo no MySQL/phpMyAdmin. Ele cria as tabelas que faltam
-- sem apagar os usuarios/perguntas ja cadastrados no banco original.
CREATE DATABASE IF NOT EXISTS usuario CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE usuario;

CREATE TABLE IF NOT EXISTS usuarios (
 id INT AUTO_INCREMENT PRIMARY KEY,
 nome VARCHAR(30) NOT NULL,
 email VARCHAR(100) NOT NULL UNIQUE,
 senha VARCHAR(255) NOT NULL,
 genero VARCHAR(30),
 data_nascimento DATE,
 estado VARCHAR(2),
 cidade VARCHAR(100)
);
-- bcrypt gera hashes maiores que os 100 caracteres definidos no SQL antigo.
ALTER TABLE usuarios MODIFY COLUMN senha VARCHAR(255) NOT NULL;

CREATE TABLE IF NOT EXISTS formas_conhecimento (
 id INT AUTO_INCREMENT PRIMARY KEY,
 nome VARCHAR(50) NOT NULL
);
CREATE TABLE IF NOT EXISTS usuario_conhecimento (
 usuario_id INT NOT NULL,
 conhecimento_id INT NOT NULL,
 PRIMARY KEY(usuario_id, conhecimento_id),
 FOREIGN KEY(usuario_id) REFERENCES usuarios(id),
 FOREIGN KEY(conhecimento_id) REFERENCES formas_conhecimento(id)
);
CREATE TABLE IF NOT EXISTS perguntas (
 id INT AUTO_INCREMENT PRIMARY KEY,
 usuario_id INT NOT NULL,
 materia VARCHAR(50) NOT NULL,
 titulo VARCHAR(120) NOT NULL,
 descricao TEXT NOT NULL,
 data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(usuario_id) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS respostas (
 id INT AUTO_INCREMENT PRIMARY KEY,
 pergunta_id INT NOT NULL,
 usuario_id INT NOT NULL,
 texto TEXT NOT NULL,
 melhor BOOLEAN NOT NULL DEFAULT FALSE,
 data_criacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(pergunta_id) REFERENCES perguntas(id) ON DELETE CASCADE,
 FOREIGN KEY(usuario_id) REFERENCES usuarios(id),
 INDEX idx_respostas_pergunta(pergunta_id)
);
CREATE TABLE IF NOT EXISTS curtidas (
 resposta_id INT NOT NULL,
 usuario_id INT NOT NULL,
 PRIMARY KEY(resposta_id,usuario_id),
 FOREIGN KEY(resposta_id) REFERENCES respostas(id) ON DELETE CASCADE,
 FOREIGN KEY(usuario_id) REFERENCES usuarios(id)
);
CREATE TABLE IF NOT EXISTS salvos (
 usuario_id INT NOT NULL,
 pergunta_id INT NOT NULL,
 PRIMARY KEY(usuario_id,pergunta_id),
 FOREIGN KEY(usuario_id) REFERENCES usuarios(id),
 FOREIGN KEY(pergunta_id) REFERENCES perguntas(id) ON DELETE CASCADE
);
