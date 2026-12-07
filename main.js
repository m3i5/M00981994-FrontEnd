const { createApp } = Vue;
const LESSON_URL = "https://m00981994-server.onrender.com";
const myApp = createApp({
  data() {
    return {
      currentView: "welcome",
      lessonsArray: [],
      cart: [],
      total: 0,
      displayCart: false,
      order: {
        cartContent: [],
        firstName: "",
        lastName: "",
        phoneNumber: "",
        email: "",
      },
      sortOrder: true,
      selected: "Name",
      orderSubmitted: false,
      searchQuery: "",
      tutors: [],
      selectedTutor: "",
    };
  },
  computed: {
    numberOfItems: function () {
      return this.cart.length;
    },
    sortedLessons: function () {
      let s = this.sortOrder;
        
      let lessonsCopy = [...this.lessonsArray]
      if(this.selectedTutor) {
        let tempArray = [];

        for (let i = 0; i < lessonsCopy.length; i++) {
            if(lessonsCopy[i].tutor === this.selectedTutor){
                tempArray.push(lessonsCopy[i])
            }
        }

        lessonsCopy = tempArray;
      }
      if (this.selected == "Price") {
        return lessonsCopy.sort(function (a, b) {
          if (s) {
            return a.price - b.price;
          }
          return b.price - a.price;
        });
      } else if (this.selected == "Name") {
        let sortedArray = lessonsCopy.sort(function (a, b) {
          let x = a.subject.toLowerCase();
          let y = b.subject.toLowerCase();

          if (x < y) return -1;
          if (x > y) return 1;
          return 0;
        });

        return s ? sortedArray : sortedArray.reverse();
      } else if (this.selected == "Availability") {
        return lessonsCopy.sort(function (a, b) {
          if (s) {
            return a.quantity - b.quantity;
          }
          return b.quantity - a.quantity;
        });
      } else if (this.selected == "Location") {
        let sortedArray = lessonsCopy.sort(function (a, b) {
          let x = a.location.toLowerCase();
          let y = b.location.toLowerCase();

          if (x < y) return -1;
          if (x > y) return 1;
          return 0;
        });

        return s ? sortedArray : sortedArray.reverse();
      }
      return lessonsCopy;
    },
    cartTotal: function () {
      return this.cart.reduce((total, item) => {
        return total + Number(item.price);
      }, 0);
    },
    formValidation: function () {
      let lettersRegex = /^[A-Za-z\s]+$/;
      let numbersRegex = /^[0-9]+$/;

      return (
        this.cart.length > 0 &&
        lettersRegex.test(this.order.firstName.trim()) &&
        lettersRegex.test(this.order.lastName.trim()) &&
        numbersRegex.test(this.order.phoneNumber.trim())
      );
    },
  },
  created() {
    this.fetchLessons();
    this.fetchTutors();
  },
  methods: {
    addToCart(lesson) {
      if (lesson.quantity > 0) {
        this.cart.push(lesson);
        lesson.quantity--;
      }
    },
    showCart() {
      this.displayCart = !this.displayCart;
    },
    canAddToCart(lesson) {
      return lesson.quantity > 0 ? true : false;
    },
    //Method that removes duplicates before sending the order POST
    //If lesson already in a cart it just appends quantity
    //else it adds entire lesson object to final object
    async placeOrder() {
      let groupedLessons = {};

      this.cart.forEach((item) => {
        let lessonID = item.id;

        if (groupedLessons[lessonID]) {
          groupedLessons[lessonID].quantity++;
        } else {
          groupedLessons[lessonID] = {
            id: lessonID,
            quantity: 1,
            subject: item.subject,
            tutor: item.tutor,
            price: item.price,
            location: item.location,
          };
        }
      });

      this.order.cartContent = Object.values(groupedLessons);

      const response = await fetch(`${LESSON_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(this.order),
      });

      if (response.ok) {

        //Upon success update quantity of each lesson, so it's displayed accordingly on the page
        for (let item of this.order.cartContent){
            await this.updateRecord(item);
        }

        this.cart = [];
        this.order.firstName = "";
        this.order.lastName = "";
        this.order.email = "";
        this.order.phoneNumber = "";
        this.order.cartContent = [];
        this.orderSubmitted = true;
      }
    },
    async fetchLessons() {
      let response = await fetch(`${LESSON_URL}/lessons`);
      this.lessonsArray = await response.json();
    },

    async fetchTutors() {
        let response = await fetch(`${LESSON_URL}/tutors`);
        this.tutors = await response.json();
    },
    imageAddress(product) {
      return LESSON_URL + "/" + product.image;
    },
    removeFromCart(index) {
      let lesson = this.cart[index];
      lesson.quantity++;
      this.cart.splice(index, 1);
    },

    //Called for each lesson ordered
    //It updates database with quantities, that otherwise would be available locally
    async updateRecord(record) {
      let lesson = this.lessonsArray.find( (l) => l.id === record.id)

      let updateBody = {
        quantity: lesson.quantity
      };

      const url = `${LESSON_URL}/lessons/` + lesson._id;
      const options = {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updateBody),
      };
      await fetch(url, options);
    },

    async searchLessons() {
        const response = await fetch (`${LESSON_URL}/search?q=${encodeURIComponent(this.searchQuery)}`);
        const results = await response.json()

        //Subtract lessons already in the local cart
        for (let i = 0; i < results.length; i++) {
            let inCart = 0;
            for (let j = 0; j < this.cart.length; j++){
                if (this.cart[j].id === results[i].id) {
                    inCart++;
                }
            }
            results[i].quantity -= inCart;
        }

        this.lessonsArray = results;
    }
  },

});

myApp.mount("#myApp");
