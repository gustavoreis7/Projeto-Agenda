const mongoose = require('mongoose');
const validator = require('validator');
const bcryptjs = require('bcryptjs');
const LoginSchema = new mongoose.Schema({
    email: { type: String, required: true },
    password: { type: String, required: true },

    descricao: String
});

const LoginModel = mongoose.model('Login', LoginSchema);

class Login {
    constructor(body) {
        this.body = body;
        this.error = [];
        this.user = null;
    }
    async login() {
        this.valida();
        if (this.error.length > 0) return;

        this.user = await LoginModel.findOne({ email: this.body.email });
        if (!this.user) {
            this.error.push('Usuário não existe');
            return;
        }

        if (!bcryptjs.compareSync(this.body.password, this.user.password)) {
            this.error.push('Senha inválida');
            return;
        }
    }

    async register() {
        this.valida();
        if (this.error.length > 0) return;

        await this.userExists();
        if (this.error.length > 0) return;

        try {
            const salt = bcryptjs.genSaltSync(10);
            this.body.password = bcryptjs.hashSync(this.body.password, salt);

            this.user = await LoginModel.create(this.body);
        } catch (e) {
            console.log(e);
            this.error.push('Erro ao criar o usuário');
        }
    }
    async userExists() {
        const user = await LoginModel.findOne({ email: this.body.email });
        if (user) this.error.push('Usuário já existe');
    }
    valida() {
        this.cleanUp();

        if (!validator.isEmail(this.body.email)) this.error.push('E-mail inválido');
        if (this.body.password.length < 3 || this.body.password.length > 50) this.error.push('Senha deve ter entre 3 e 50 caracteres');
    }
    cleanUp() {
        for (const key in this.body) {
            if (typeof this.body[key] !== 'string') {
                this.body[key] = '';
            }
        }
        this.body = {
            email: this.body.email,
            password: this.body.password
        };
    }

}

module.exports = Login;
