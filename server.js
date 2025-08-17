require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const flash = require('connect-flash');
const path = require('path');
const helmet = require('helmet');
const csrf = require('csurf');
const routes = require('./routes');
const { middlewareGlobal, checkCsrfError, csrfMiddleware } = require('./src/middlewares/middleware');

// Configuração inicial
const app = express();

// Conexão com MongoDB
mongoose.connect(process.env.CONNECTIONSTRING, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
  .then(() => {
    console.log('Conectado ao MongoDB');
    app.emit('pronto');
  })
  .catch(e => console.log(e));

// Configurações de proxy (IMPORTANTE)
app.set('trust proxy', 1); // Nível 1 para confiar no primeiro proxy
app.enable('trust proxy');

// Middleware para forçar HTTP
app.use((req, res, next) => {
  req.headers['x-forwarded-proto'] = 'http'; // Força protocolo HTTP
  next();
});

// Configurações de segurança
app.use(helmet({
  contentSecurityPolicy: false // Desativa se estiver bloqueando recursos
}));

// Configuração de sessão
const sessionOptions = session({
  secret: process.env.SESSION_SECRET || 'segredo-dev',
  store: MongoStore.create({ mongoUrl: process.env.CONNECTIONSTRING }),
  resave: false,
  saveUninitialized: false,
  proxy: true, // Necessário para proxy reverso
  cookie: {
    maxAge: 1000 * 60 * 60 * 24 * 7, // 1 semana
    httpOnly: true,
    secure: false, // FORÇA HTTP
    sameSite: 'lax'
  }
});
app.use(sessionOptions);
app.use(flash());

// Configurações de views
app.set('views', path.resolve(__dirname, 'src', 'views'));
app.set('view engine', 'ejs');

// Middlewares
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.resolve(__dirname, 'public')));

// CSRF Protection
app.use(csrf());
app.use(middlewareGlobal);
app.use(checkCsrfError);
app.use(csrfMiddleware);

// Rotas
app.use(routes);

// Rota 404
app.use((req, res) => {
  res.status(404).render('404', {
    layout: 'error',
    url: req.url
  });
});

// Inicia servidor
app.on('pronto', () => {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`\nServidor rodando em http://localhost:${PORT}`);
    console.log(`Ambiente: ${process.env.NODE_ENV || 'development'}\n`);
  });
});

// Tratamento de erros globais
process.on('unhandledRejection', (err) => {
  console.error('Erro não tratado (rejeição):', err);
});

process.on('uncaughtException', (err) => {
  console.error('Erro não tratado (exceção):', err);
});

